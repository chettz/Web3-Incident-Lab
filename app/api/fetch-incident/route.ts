import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";
import type { AnyNode, Element as DomElement } from "domhandler";
import OpenAI from "openai";
import { createServiceClient } from "@/lib/supabase/server";
import type { IncidentInsert } from "@/lib/types";
import { INCIDENT_ANALYSIS_PROMPT } from "@/lib/prompts/incident-analysis";
import { enrichIncidentTitle } from "@/lib/incident-loss";
import {
  AVAILABLE_REFERENCE_SITES,
  DEFAULT_SOURCES,
  type ReferenceSourceId,
} from "@/lib/reference-sites";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// rekt.news 전용 상수
const REKT_BASE = "https://rekt.news";
const REKT_LISTING = "https://rekt.news/ko";
const REKT_TOTAL_PAGES = 41;
const REKT_BATCH_SIZE = 10; // 한 번에 병렬 탐색할 페이지 수

// ---------------------------------------------------------------------------
// 공통 스크래핑 유틸
// ---------------------------------------------------------------------------

// JS 렌더링이 필요하거나 스크래핑이 어려운 도메인 목록
const JINA_DOMAINS = ["medium.com", "x.com", "twitter.com", "substack.com", "rekt.news"];

function detectSource(url: string): "X" | "Website" {
  return url.includes("x.com") || url.includes("twitter.com") ? "X" : "Website";
}

function needsJina(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.replace("www.", "");
    return JINA_DOMAINS.some((d) => hostname === d || hostname.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

/**
 * Jina AI Reader를 통해 텍스트를 가져옵니다.
 * API 키 불필요. JS 렌더링된 결과를 마크다운으로 반환합니다.
 * https://r.jina.ai/{url}
 */
async function fetchViaJina(url: string, timeoutMs = 20_000): Promise<string> {
  const jinaUrl = `https://r.jina.ai/${url}`;
  const res = await fetch(jinaUrl, {
    headers: {
      // text/plain은 링크가 제거되는 경우가 있어, 마크다운(링크 유지) 우선
      Accept: "text/markdown, text/plain;q=0.9, */*;q=0.8",
      "User-Agent": "Mozilla/5.0 (compatible; Web3SecurityBot/1.0)",
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`Jina HTTP ${res.status}`);
  const text = await res.text();
  return text.trim().slice(0, 16000);
}

async function fetchHtml(url: string, timeoutMs = 15_000): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; Web3SecurityBot/1.0; +https://web3security.news)",
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/** 블록 탐색기·스캔 URL 등 온체인 링크 힌트 */
const ONCHAIN_URL_HINT =
  /etherscan\.|basescan\.|arbiscan\.|snowtrace\.|bscscan\.|polygonscan\.|optimistic\.etherscan\.|lineascan\.|blastscan\.|scrollscan\.|snowscan\.|ftmscan\.|celoscan\.|gnosisscan\.|moonscan\.|aurorascan\.|sourcify\.|blockscout\.|scan\.(link|org)|explorer\.|btc\.com\/|blockchair\.com/i;

function isStrictEvmAddress(s: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(s.trim());
}

function isStrictEvmTxHash(s: string): boolean {
  return /^0x[a-fA-F0-9]{64}$/.test(s.trim());
}

/** 앵커 텍스트 또는 URL이 트랜잭션/주소 링크로 보이면 마크다운 링크로 보존 */
function shouldPreserveOnchainLinkMarkdown(label: string, absUrl: string): boolean {
  const t = label.trim().replace(/\s+/g, "");
  if (isStrictEvmAddress(t) || isStrictEvmTxHash(t)) return true;
  if (!ONCHAIN_URL_HINT.test(absUrl)) return false;
  if (/\/(tx|address|token)\/0x[a-fA-F0-9]{40,64}/i.test(absUrl)) return true;
  if (/[?&]tx=0x[a-fA-F0-9]{64}/i.test(absUrl)) return true;
  return false;
}

/**
 * article/main 등 본문 노드를 직렬화하면서, 트랜잭션·지갑 주소에 건 <a href>를 [text](url)로 남깁니다.
 */
function serializeArticleDomForAi(
  $: cheerio.CheerioAPI,
  $nodes: cheerio.Cheerio<AnyNode>,
  baseUrl: string
): string {
  let result = "";
  $nodes.each((_: number, node: AnyNode) => {
    if (node.type === "text") {
      result += (node as { data?: string }).data ?? "";
      return;
    }
    if (node.type !== "tag") return;
    const el = node as DomElement;
    const tag = (el.name ?? "").toLowerCase();
    if (["script", "style", "noscript"].includes(tag)) return;

    const $node = $(node);

    if (tag === "br") {
      result += " ";
      return;
    }

    if (tag === "a") {
      const href = $node.attr("href");
      const inner = serializeArticleDomForAi($, $node.contents(), baseUrl);
      const label = inner.trim().replace(/\s+/g, " ");
      if (href && label) {
        try {
          const abs = new URL(href, baseUrl).href;
          if (abs.startsWith("http") && shouldPreserveOnchainLinkMarkdown(label, abs)) {
            result += `[${label}](${abs})`;
            return;
          }
        } catch {
          /* invalid href */
        }
      }
      result += inner;
      return;
    }

    const blockTags = new Set([
      "p",
      "div",
      "li",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "tr",
      "section",
      "article",
      "blockquote",
      "ul",
      "ol",
      "table",
      "tbody",
      "thead",
    ]);
    const inner = serializeArticleDomForAi($, $node.contents(), baseUrl);
    result += blockTags.has(tag) ? ` ${inner} ` : inner;
  });
  return result;
}

function extractArticleTextWithAddressLinks(html: string, pageUrl: string): string {
  const $ = cheerio.load(html);
  $("script, style, noscript, nav, footer, header, aside, [aria-hidden='true']").remove();
  const $root =
    $("article").first().length > 0
      ? $("article").first()
      : $("main").first().length > 0
        ? $("main").first()
        : $('[role="main"]').first().length > 0
          ? $('[role="main"]').first()
          : $(".post-content, .entry-content, .article-body").first().length > 0
            ? $(".post-content, .entry-content, .article-body").first()
            : $("body");

  const raw = serializeArticleDomForAi($, $root.contents(), pageUrl);
  return raw.replace(/\s+/g, " ").trim().slice(0, 16000);
}

/**
 * URL에 따라 적절한 방법으로 텍스트를 가져옵니다.
 * - Jina 대상 도메인(Medium, X 등): Jina AI Reader 사용
 * - 일반 사이트: cheerio HTML 파싱
 */
async function scrapeText(url: string): Promise<string> {
  if (needsJina(url)) {
    console.log(`[scrape] Jina AI Reader 사용: ${url}`);
    return fetchViaJina(url);
  }

  const html = await fetchHtml(url);
  return extractArticleTextWithAddressLinks(html, url);
}

// ---------------------------------------------------------------------------
// 1단계: 프로토콜명 추출 (gpt-4o-mini — 빠르고 저렴)
// ---------------------------------------------------------------------------

interface ProtocolResult {
  name: string;
  tokensInput: number;
  tokensOutput: number;
}

async function extractProtocolName(text: string): Promise<ProtocolResult> {
  const completion = await openai.chat.completions.create({
    model: "gpt-4.1-nano",
    temperature: 0,
    max_tokens: 60,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          'Extract the exact name of the hacked/exploited DeFi protocol or project from the text. Respond with JSON: {"protocol": "<name>"}. If not identifiable, use {"protocol": ""}.',
      },
      { role: "user", content: text.slice(0, 3000) },
    ],
  });

  const tokensInput = completion.usage?.prompt_tokens ?? 0;
  const tokensOutput = completion.usage?.completion_tokens ?? 0;

  try {
    const parsed = JSON.parse(completion.choices[0].message.content ?? "{}");
    return { name: (parsed.protocol ?? "").trim(), tokensInput, tokensOutput };
  } catch {
    return { name: "", tokensInput, tokensOutput };
  }
}

/**
 * 모델별 토큰 단가 ($/1M tokens)
 */
const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  "gpt-4.1":      { input: 2.00,  output: 8.00  },
  "gpt-4.1-mini": { input: 0.40,  output: 1.60  },
  "gpt-4.1-nano": { input: 0.10,  output: 0.40  },
  "gpt-4o":       { input: 2.50,  output: 10.00 },
  "gpt-4o-mini":  { input: 0.15,  output: 0.60  },
};

function calcCost(model: string, inputTokens: number, outputTokens: number): number {
  const pricing = MODEL_PRICING[model] ?? { input: 2.00, output: 8.00 };
  return (inputTokens * pricing.input + outputTokens * pricing.output) / 1_000_000;
}

// ---------------------------------------------------------------------------
// 2단계: 레퍼런스 사이트에서 관련 글 탐색
// ---------------------------------------------------------------------------

interface FoundArticle {
  site: string;
  url: string;
  title: string;
  text: string;
}

/**
 * 레퍼런스 사이트의 목록 페이지를 스크래핑한 뒤,
 * 프로토콜명이 포함된 링크를 찾아 해당 글을 스크래핑합니다.
 */
async function searchReferenceSite(
  listingUrl: string,
  protocolName: string
): Promise<FoundArticle | null> {
  let listingHtml: string;
  try {
    listingHtml = await fetchHtml(listingUrl, 12_000);
  } catch {
    return null;
  }

  const $ = cheerio.load(listingHtml);
  const baseUrl = new URL(listingUrl).origin;
  const keyword = protocolName.toLowerCase();

  // 페이지 내 모든 링크를 순회하며 프로토콜명 매칭
  let bestHref = "";
  let bestTitle = "";

  $("a").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    const linkText = $(el).text().trim();
    const ariaLabel = $(el).attr("aria-label") ?? "";
    const combined = `${linkText} ${ariaLabel} ${href}`.toLowerCase();

    if (combined.includes(keyword) && !bestHref) {
      // 상대 경로를 절대 경로로 변환
      try {
        bestHref = href.startsWith("http") ? href : new URL(href, baseUrl).href;
        bestTitle = linkText.slice(0, 120);
      } catch {
        // 잘못된 href 무시
      }
    }
  });

  if (!bestHref) return null;

  // 찾은 글 스크래핑
  try {
    const articleHtml = await fetchHtml(bestHref, 12_000);
    const articleText = extractArticleTextWithAddressLinks(articleHtml, bestHref);
    if (articleText.length < 200) return null;

    return {
      site: new URL(listingUrl).hostname,
      url: bestHref,
      title: bestTitle,
      text: articleText.slice(0, 8000),
    };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// rekt.news 전용 탐색 (41페이지 전체 커버)
// ---------------------------------------------------------------------------

/**
 * 프로토콜명을 rekt.news URL 슬러그 후보로 변환합니다.
 * 예) "Euler Finance" → ["euler-finance-rekt", "euler-rekt"]
 */
function toRektSlugs(protocolName: string): string[] {
  const base = protocolName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, "-");

  const firstWord = base.split("-")[0];

  return [
    `${base}-rekt`,
    `${firstWord}-rekt`,
    base,                // 슬러그 자체가 제목인 경우
  ].filter((s, i, arr) => arr.indexOf(s) === i); // 중복 제거
}

/**
 * Jina로 가져온 마크다운 텍스트에서 rekt.news 기사 URL을 추출합니다.
 * Jina는 [제목](URL) 형식으로 링크를 반환합니다.
 */
function extractRektArticleUrl(jinaText: string, keyword: string): string | null {
  const slug = keyword.replace(/\s+/g, "-").toLowerCase();

  // 마크다운 링크 [text](url) 중 프로토콜명 또는 슬러그가 포함된 것 탐색
  const mdLinkRe = /\[([^\]]*)\]\((https:\/\/rekt\.news\/[^)]+)\)/gi;
  let m: RegExpExecArray | null;
  while ((m = mdLinkRe.exec(jinaText)) !== null) {
    const [, text, url] = m;
    const combined = `${text} ${url}`.toLowerCase();
    if (combined.includes(keyword.toLowerCase()) || combined.includes(slug)) {
      return url.split("?")[0]; // 쿼리스트링 제거
    }
  }

  // 평문 URL 중 슬러그 매칭
  const urlRe = /https:\/\/rekt\.news\/([a-z0-9-]+)/gi;
  while ((m = urlRe.exec(jinaText)) !== null) {
    if (m[1].includes(slug) || m[1].includes(keyword.split(" ")[0].toLowerCase())) {
      return `${REKT_BASE}/${m[1]}`;
    }
  }

  return null;
}

/**
 * rekt.news 전체 41페이지를 배치 단위로 병렬 탐색합니다.
 *
 * 전략:
 * 1. 직접 URL 시도: /protocol-slug-rekt (캐시 히트 시 즉시 반환)
 * 2. 실패 시 목록 페이지를 BATCH_SIZE씩 병렬 탐색 → 발견 즉시 중단
 */
async function searchRektNews(protocolName: string): Promise<FoundArticle | null> {
  const keyword = protocolName.toLowerCase();

  // ── 1. 직접 URL 시도 ──────────────────────────────────────────────────
  for (const slug of toRektSlugs(protocolName)) {
    const directUrl = `${REKT_BASE}/${slug}`;
    try {
      const text = await fetchViaJina(directUrl, 10_000);
      if (text.length > 300 && text.toLowerCase().includes(keyword)) {
        console.log(`[rekt] 직접 URL 히트: ${directUrl}`);
        return { site: "rekt.news", url: directUrl, title: slug, text: text.slice(0, 8000) };
      }
    } catch {
      // 404 등 — 다음 슬러그 시도
    }
  }

  // ── 2. 목록 페이지 배치 탐색 (0 ~ REKT_TOTAL_PAGES-1) ──────────────────
  for (let batchStart = 0; batchStart < REKT_TOTAL_PAGES; batchStart += REKT_BATCH_SIZE) {
    const pageNums = Array.from(
      { length: Math.min(REKT_BATCH_SIZE, REKT_TOTAL_PAGES - batchStart) },
      (_, i) => batchStart + i
    );

    const batchResults = await Promise.allSettled(
      pageNums.map(async (pageNum) => {
        const pageUrl = pageNum === 0
          ? REKT_LISTING
          : `${REKT_LISTING}?page=${pageNum}`;
        const text = await fetchViaJina(pageUrl, 12_000);
        return { pageNum, text };
      })
    );

    for (const result of batchResults) {
      if (result.status !== "fulfilled") continue;
      const { pageNum, text } = result.value;

      if (!text.toLowerCase().includes(keyword)) continue;

      console.log(`[rekt] 목록 페이지 ${pageNum}에서 프로토콜 발견`);

      // 기사 URL 추출
      const articleUrl = extractRektArticleUrl(text, protocolName);
      if (!articleUrl) continue;

      try {
        const articleText = await fetchViaJina(articleUrl, 12_000);
        if (articleText.length < 200) continue;
        return {
          site: "rekt.news",
          url: articleUrl,
          title: protocolName + " - Rekt",
          text: articleText.slice(0, 8000),
        };
      } catch {
        continue;
      }
    }
  }

  console.log(`[rekt] "${protocolName}" 관련 글 없음`);
  return null;
}

/**
 * 선택된 레퍼런스 사이트만 병렬 탐색합니다.
 * 실패한 사이트는 조용히 건너뜁니다.
 */
async function gatherReferenceSources(
  protocolName: string,
  selectedSources: ReferenceSourceId[] = DEFAULT_SOURCES
): Promise<FoundArticle[]> {
  if (!protocolName) return [];

  const generalSiteUrls = Object.entries(AVAILABLE_REFERENCE_SITES)
    .filter(([id]) => selectedSources.includes(id as ReferenceSourceId))
    .map(([, url]) => url);

  const shouldSearchRekt = selectedSources.includes("rekt");

  const [generalResults, rektResult] = await Promise.all([
    Promise.allSettled(
      generalSiteUrls.map((site) => searchReferenceSite(site, protocolName))
    ),
    shouldSearchRekt ? searchRektNews(protocolName) : Promise.resolve(null),
  ]);

  const found: FoundArticle[] = generalResults
    .filter(
      (r): r is PromiseFulfilledResult<FoundArticle> =>
        r.status === "fulfilled" && r.value !== null
    )
    .map((r) => r.value);

  if (rektResult) found.push(rektResult);

  return found;
}

// ---------------------------------------------------------------------------
// 3단계: 종합 AI 분석 (gpt-4o)
// ---------------------------------------------------------------------------

interface AIResult {
  title: string;
  incident_date?: string | null;
  lost_amount: string;
  attack_vector: string;
  attack_vector_description: string;
  summary_kr: string;
  tokensInput: number;
  tokensOutput: number;
}

function buildUserContent(
  primaryText: string,
  primaryUrl: string,
  references: FoundArticle[]
): string {
  let content = `아래 자료들을 종합하여 JSON으로 응답하세요.\n\n`;
  content += `## 주요 출처 (분석 대상 URL)\n출처: ${primaryUrl}\n\n${primaryText}\n`;

  if (references.length > 0) {
    content += `\n${"─".repeat(60)}\n`;
    content += `## 레퍼런스 사이트에서 수집한 추가 자료 (${references.length}건)\n`;
    content += `아래 자료들은 동일한 사고를 다른 보안 기관에서 분석한 내용입니다.\n`;
    content += `원문과 일치하는 정보는 확정 사실로, 원문에 없고 레퍼런스에만 있는 정보는 "(출처: ${references.map((r) => r.site).join(", ")})" 형태로 병기하세요.\n\n`;

    references.forEach((ref, i) => {
      content += `### 추가 자료 ${i + 1}: ${ref.site}\n`;
      content += `URL: ${ref.url}\n`;
      if (ref.title) content += `제목: ${ref.title}\n`;
      content += `\n${ref.text}\n\n`;
    });
  }

  return content;
}

async function analyzeWithAI(
  primaryText: string,
  primaryUrl: string,
  references: FoundArticle[]
): Promise<AIResult> {
  const userContent = buildUserContent(primaryText, primaryUrl, references);

  const completion = await openai.chat.completions.create({
    model: "gpt-4.1",
    temperature: 0.2,
    max_tokens: 16000, // gpt-4o 최대치 — 긴 원문도 정보 손실 없이 처리
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: INCIDENT_ANALYSIS_PROMPT },
      { role: "user", content: userContent },
    ],
  });

  const raw = completion.choices[0].message.content ?? "";
  const tokensInput = completion.usage?.prompt_tokens ?? 0;
  const tokensOutput = completion.usage?.completion_tokens ?? 0;

  try {
    const parsed = JSON.parse(raw);
    if (!parsed.title || !parsed.summary_kr) {
      throw new Error("필수 필드 누락");
    }
    if (!parsed.attack_vector?.trim()) {
      parsed.attack_vector = "미확인";
    }
    if (!parsed.attack_vector_description?.trim()) {
      parsed.attack_vector_description = "";
    }
    if (!parsed.lost_amount?.trim()) {
      parsed.lost_amount = "미확인";
    }

    return { ...parsed, tokensInput, tokensOutput } as AIResult;
  } catch {
    throw new Error("AI 응답 파싱 실패: " + raw.slice(0, 300));
  }
}

// ---------------------------------------------------------------------------
// POST /api/fetch-incident
// ---------------------------------------------------------------------------

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const url: string = (body?.url ?? "").trim();
    const selectedSources: ReferenceSourceId[] = Array.isArray(body?.selectedSources)
      ? body.selectedSources
      : DEFAULT_SOURCES;

    if (!url || !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { error: "유효한 URL을 입력해 주세요." },
        { status: 400 }
      );
    }

    // 1. 원문 스크래핑 (Medium/X는 Jina AI Reader 자동 사용)
    let primaryText: string;
    try {
      primaryText = await scrapeText(url);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return NextResponse.json(
        { error: `페이지 수집 실패: ${msg}` },
        { status: 502 }
      );
    }

    if (primaryText.length < 100) {
      return NextResponse.json(
        { error: "페이지에서 충분한 텍스트를 가져올 수 없습니다." },
        { status: 422 }
      );
    }

    // 2. 프로토콜명 추출
    const supabase = createServiceClient();

    const protocolResult = await extractProtocolName(primaryText);
    const protocolName = protocolResult.name;
    console.log(`[fetch-incident] 프로토콜명: "${protocolName}"`);

    // 3. 레퍼런스 탐색
    const references = await gatherReferenceSources(protocolName, selectedSources);
    console.log(
      `[fetch-incident] 레퍼런스 수집: ${references.length}건`,
      references.map((r) => r.site)
    );

    // 4. 종합 AI 분석
    let aiResult: AIResult;
    try {
      aiResult = await analyzeWithAI(primaryText, url, references);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return NextResponse.json(
        { error: `AI 분석 실패: ${msg}` },
        { status: 502 }
      );
    }

    console.log(
      `[fetch-incident] attack_vector="${aiResult.attack_vector}" desc="${aiResult.attack_vector_description}"`
    );

    let resolvedTitle = aiResult.title;
    try {
      resolvedTitle = await enrichIncidentTitle(
        aiResult.title,
        aiResult.lost_amount,
        aiResult.incident_date ?? null
      );
    } catch (err) {
      console.warn("[fetch-incident] 제목 한화 보강 실패:", err);
    }

    // 5. 토큰 합산 및 비용 계산
    const totalInput  = protocolResult.tokensInput  + aiResult.tokensInput;
    const totalOutput = protocolResult.tokensOutput + aiResult.tokensOutput;
    const costUsd =
      calcCost("gpt-4.1-nano", protocolResult.tokensInput, protocolResult.tokensOutput) +
      calcCost("gpt-4.1",      aiResult.tokensInput,      aiResult.tokensOutput);

    console.log(
      `[fetch-incident] 토큰: 입력 ${totalInput} / 출력 ${totalOutput} / 비용 $${costUsd.toFixed(6)}`
    );

    // 6. Supabase insert
    const payload: IncidentInsert = {
      original_url: url,
      source: detectSource(url),
      title: resolvedTitle,
      incident_date: aiResult.incident_date ?? null,
      lost_amount: aiResult.lost_amount,
      attack_vector: aiResult.attack_vector,
      attack_description: aiResult.attack_vector_description,
      summary_kr: aiResult.summary_kr,
      tokens_input:  totalInput,
      tokens_output: totalOutput,
      cost_usd:      costUsd,
      hidden:        false,
    };

    const { data, error } = await supabase
      .from("incidents")
      .insert(payload)
      .select()
      .single();

    if (error) {
      console.error("[Supabase] Insert failed:", error);
      return NextResponse.json(
        { error: `데이터베이스 저장 실패: ${error.message}` },
        { status: 500 }
      );
    }

    // 7. attack_vector를 categories 테이블에 upsert
    if (aiResult.attack_vector && aiResult.attack_vector !== "미확인") {
      await supabase
        .from("attack_vector_categories")
        .upsert({ name: aiResult.attack_vector }, { onConflict: "name", ignoreDuplicates: true });
    }

    return NextResponse.json({
      id: data.id,
      title: data.title,
      lost_amount: data.lost_amount,
      protocol: protocolName,
      attackVector: aiResult.attack_vector,
      referencesFound: references.length,
      referenceSites: references.map((r) => r.site),
      message:
        references.length > 0
          ? `${references.length}개 레퍼런스 사이트의 추가 분석을 종합하여 저장했습니다.`
          : "저장되었습니다. (레퍼런스 사이트에서 관련 글을 찾지 못했습니다)",
    });
  } catch (err) {
    console.error("[fetch-incident] Unexpected error:", err);
    return NextResponse.json(
      { error: "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
