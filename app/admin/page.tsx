"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ReferenceSourceId } from "@/lib/reference-sites";

type Status = "idle" | "loading" | "success" | "error";

interface FetchResult {
  title?: string;
  message?: string;
  referencesFound?: number;
  referenceSites?: string[];
}

const REFERENCE_SITE_OPTIONS: { id: ReferenceSourceId; label: string; desc: string }[] = [
  { id: "hypernative", label: "Hypernative Blog", desc: "hypernative.io/blog" },
  { id: "chainalysis", label: "Chainalysis Blog", desc: "chainalysis.com" },
  { id: "blocksec", label: "BlockSec Blog", desc: "blocksec.com/blog" },
  { id: "rekt", label: "rekt.news", desc: "전체 41페이지 탐색" },
];

export default function AdminPage() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<FetchResult | null>(null);
  const [selectedSources, setSelectedSources] = useState<ReferenceSourceId[]>(
    REFERENCE_SITE_OPTIONS.map((s) => s.id)
  );

  function toggleSource(id: ReferenceSourceId) {
    setSelectedSources((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const trimmedUrl = url.trim();
    if (!trimmedUrl) return;

    setStatus("loading");
    setResult(null);

    try {
      const res = await fetch("/api/fetch-incident", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmedUrl, selectedSources }),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setResult({ message: data.error ?? "알 수 없는 오류가 발생했습니다." });
        return;
      }

      setStatus("success");
      setResult({
        title: data.title,
        message: data.message,
        referencesFound: data.referencesFound,
        referenceSites: data.referenceSites,
      });
      setUrl("");
    } catch {
      setStatus("error");
      setResult({ message: "네트워크 오류가 발생했습니다. 다시 시도해 주세요." });
    }
  }

  async function handleLogout() {
    await fetch("/api/admin-auth", { method: "DELETE" });
    router.push("/admin-login");
    router.refresh();
  }

  const isLoading = status === "loading";

  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* Page header */}
      <div className="mb-10 flex items-start justify-between gap-4">
        <div>
          <span className="text-xs text-base-content/45 uppercase tracking-widest block mb-2">
            Admin / Backoffice
          </span>
          <h1 className="text-2xl font-bold text-base-content mb-2">
            인시던트 데이터 수집
          </h1>
          <p className="text-sm text-base-content/65">
            보안 보고서 URL을 입력하면 AI가 내용을 분석하여 한국어 기술 문서로
            정리한 뒤 데이터베이스에 저장합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="text-xs text-base-content/45 hover:text-base-content border border-transparent hover:border-base-300 px-2 py-1 shrink-0"
        >
          로그아웃
        </button>
      </div>

      <div className="section-divider" />

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* URL input */}
        <div>
          <label
            htmlFor="url-input"
            className="block text-xs font-medium text-base-content/85 uppercase tracking-wider mb-2"
          >
            분석 대상 URL
          </label>
          <input
            id="url-input"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://blocksec.com/... 또는 https://x.com/..."
            required
            disabled={isLoading}
            className="input-minimal"
          />
        </div>

        {/* Reference site selector */}
        <div>
          <p className="text-xs font-medium text-base-content/85 uppercase tracking-wider mb-3">
            참조 사이트 선택
          </p>
          <div className="grid grid-cols-2 gap-2">
            {REFERENCE_SITE_OPTIONS.map((site) => {
              const checked = selectedSources.includes(site.id);
              return (
                <label
                  key={site.id}
                  className={`flex items-start gap-3 p-3 border cursor-pointer transition-colors ${
                    checked
                      ? "border-primary bg-base-200"
                      : "border-base-300 hover:border-neutral/60"
                  } ${isLoading ? "opacity-50 pointer-events-none" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSource(site.id)}
                    disabled={isLoading}
                    className="mt-0.5 accent-primary shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-base-content">{site.label}</p>
                    <p className="text-xs text-base-content/45 truncate">{site.desc}</p>
                  </div>
                </label>
              );
            })}
          </div>
          {selectedSources.length === 0 && (
            <p className="mt-2 text-xs text-warning">
              참조 사이트를 하나 이상 선택하거나, 모두 해제하면 원문만 번역합니다.
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading || !url.trim()}
          className="btn-minimal w-full justify-center"
        >
          {isLoading ? (
            <>
              <span className="inline-block w-3 h-3 border border-primary-content border-t-transparent rounded-full animate-spin" />
              AI 번역 및 요약 중...
            </>
          ) : (
            "데이터 번역 및 요약"
          )}
        </button>
      </form>

      {/* Result feedback */}
      {result && (
        <div
          className={`mt-6 p-4 border text-sm ${
            status === "success"
              ? "border-success/35 bg-success/10 text-base-content"
              : "border-error/35 bg-error/10 text-error"
          }`}
        >
          {status === "success" && result.referencesFound !== undefined && (
            <p className="text-xs mb-2 opacity-80">
              {result.referencesFound > 0
                ? `📎 레퍼런스 ${result.referencesFound}건 종합: ${result.referenceSites?.join(", ")}`
                : "레퍼런스 사이트에서 관련 글을 찾지 못했습니다."}
            </p>
          )}
          {status === "success" && result.title && (
            <p className="font-semibold mb-1">{result.title}</p>
          )}
          <p>{result.message}</p>
        </div>
      )}

      <div className="section-divider" />

      {/* Usage guide */}
      <div className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
          AI 분석 포맷
        </h2>
        <div className="border border-base-300 p-4">
          <ol className="text-xs text-base-content/70 space-y-1.5 list-decimal list-inside">
            <li>
              <span className="font-medium">사고 개요</span>
              {" "}— 프로토콜, 날짜, 체인, 피해액, 공격 유형
            </li>
            <li>
              <span className="font-medium">기술적 취약점 분석</span>
              {" "}— 취약점 원인, 컨트랙트 구조, 함수 로직
            </li>
            <li>
              <span className="font-medium">공격 시나리오</span>
              {" "}— 단계별 공격 흐름, 트랜잭션 해시, 자금 이동 경로
            </li>
            <li>
              <span className="font-medium">피해 규모 및 사후 대응</span>
              {" "}— 손실 규모, 팀 대응, 복구 계획, 패치 현황
            </li>
          </ol>
        </div>
        <p className="text-xs text-base-content/45">
          원문 정보를 빠짐없이 담되, 자연스러운 한국어 보안 기술 문서로 재구성합니다.
          참조 사이트에서 동일 사고를 찾으면 해당 내용도 통합합니다.
        </p>
      </div>
    </div>
  );
}
