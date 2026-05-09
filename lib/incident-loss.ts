/**
 * 피해 금액(USD 등) 파싱, 과거 환율 조회(Frankfurter/ECB), 제목 한화 보조 표기.
 */

/** USD 규모 문자열 → USD 금액(숫자). 파싱 불가 시 null */
export function parseUsdLossAmount(raw: string): number | null {
  const s = raw.replace(/[,\uFF0C]/g, "").replace(/\u00a0/g, " ").trim();
  if (!s || /미확인|unknown|n\/a/i.test(s)) return null;

  const tryParse = (pattern: RegExp, mult: number): number | null => {
    const m = s.match(pattern);
    if (!m) return null;
    const n = parseFloat(m[1]);
    if (!Number.isFinite(n)) return null;
    return n * mult;
  };

  const billion = 1e9;
  const million = 1e6;
  const trillion = 1e12;
  const thousand = 1e3;

  const parsed =
    tryParse(/\$?\s*([\d.]+)\s*trillion\b/i, trillion) ??
    tryParse(/\$?\s*([\d.]+)\s*billion\b/i, billion) ??
    tryParse(/\$?\s*([\d.]+)\s*million\b/i, million) ??
    tryParse(/\$?\s*([\d.]+)\s*thousand\b/i, thousand) ??
    tryParse(/\$?\s*([\d.]+)\s*T\b/i, trillion) ??
    tryParse(/\$?\s*([\d.]+)\s*B\b/i, billion) ??
    tryParse(/\$?\s*([\d.]+)\s*M\b/i, million) ??
    tryParse(/\$?\s*([\d.]+)\s*K\b/i, thousand);

  if (parsed != null) return parsed;

  const bare = s.match(/^\$?\s*([\d.]+)\s*$/);
  if (bare) {
    const n = parseFloat(bare[1]);
    if (Number.isFinite(n) && n >= 1_000_000) return n;
  }

  return null;
}

/** Frankfurter: ECB 기준, 해당일(또는 영업일 근접) USD→KRW 레이트 */
export async function fetchUsdToKrwRate(
  isoDate: string | null | undefined
): Promise<number | null> {
  const d =
    isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate)
      ? isoDate
      : new Date().toISOString().slice(0, 10);
  try {
    const res = await fetch(`https://api.frankfurter.app/${d}?from=USD&to=KRW`, {
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { rates?: { KRW?: number } };
    const r = data.rates?.KRW;
    if (typeof r === "number" && r > 0) return r;
  } catch {
    /* ignore */
  }
  return null;
}

export function formatKrwApprox(won: number): string {
  if (!Number.isFinite(won) || won <= 0) return "";
  const trunc1 = (x: number) => Math.round(x * 10) / 10;

  if (won >= 1e12) {
    const jo = won / 1e12;
    return jo >= 100 ? `약 ${Math.round(jo)}조원` : `약 ${trunc1(jo)}조원`;
  }
  if (won >= 1e8) {
    const eok = won / 1e8;
    return eok >= 100 ? `약 ${Math.round(eok)}억원` : `약 ${trunc1(eok)}억원`;
  }
  if (won >= 1e4) {
    return `약 ${Math.round(won / 1e4).toLocaleString("ko-KR")}만원`;
  }
  return `약 ${Math.round(won).toLocaleString("ko-KR")}원`;
}

/** 제목 끝의 ` 피해` 앞에 ` (약…원)` 삽입 */
export function appendKrwToTitle(title: string, krwLabel: string): string {
  const t = title.trimEnd();
  if (!krwLabel.trim()) return title;
  if (/\(약[^)]*원\)\s*피해\s*$/.test(t)) return title;

  const pihae = " 피해";
  const idx = t.lastIndexOf(pihae);
  if (idx === -1) return `${t} (${krwLabel})`;
  return `${t.slice(0, idx).trimEnd()} (${krwLabel})${t.slice(idx)}`;
}

export async function enrichIncidentTitle(
  title: string,
  lostAmount: string,
  incidentDate: string | null | undefined
): Promise<string> {
  const usd = parseUsdLossAmount(lostAmount);
  if (usd == null) return title;
  const rate = await fetchUsdToKrwRate(incidentDate ?? null);
  if (rate == null) return title;
  const krwLabel = formatKrwApprox(usd * rate);
  if (!krwLabel) return title;
  return appendKrwToTitle(title, krwLabel);
}

/** 제목에서 피해액·한화 괄호 구간 (연한 빨강 표시용) */
export function lossHighlightRange(
  title: string,
  lostAmount: string
): { start: number; end: number } | null {
  if (!lostAmount?.trim() || lostAmount === "미확인") return null;
  const needle = lostAmount.trim();
  const start = title.indexOf(needle);
  if (start < 0) return null;
  let end = start + needle.length;
  const rest = title.slice(end);
  const m = rest.match(/^\s*\(약[^)]*원\)/);
  if (m) end += m[0].length;
  return { start, end };
}
