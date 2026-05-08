"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import type { Incident } from "@/lib/types";
import { getCategoryColor } from "@/lib/categoryColor";

interface Props {
  incident: Incident;
  categories: string[];
  /** 관리자 세션 있음 또는 ADMIN 미설정(개발) */
  canManage: boolean;
}

function CategoryBadge({ name }: { name: string }) {
  const { bg, text, border } = getCategoryColor(name);
  return (
    <span
      className="text-xs font-medium px-2 py-0.5 rounded-sm"
      style={{ backgroundColor: bg, color: text, border: `1px solid ${border}` }}
    >
      {name}
    </span>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function IncidentDetail({ incident, categories, canManage }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const editMode = canManage && editing;

  useEffect(() => {
    if (!canManage) setEditing(false);
  }, [canManage]);

  const [form, setForm] = useState({
    title: incident.title,
    lost_amount: incident.lost_amount,
    attack_vector: incident.attack_vector,
    attack_description: incident.attack_description ?? "",
    summary_kr: incident.summary_kr,
  });

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSave() {
    setSaving(true);
    setSaveError(null);

    try {
      const res = await fetch(`/api/incidents/${incident.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setSaveError(data.error ?? "저장 중 오류가 발생했습니다.");
        return;
      }

      setEditing(false);
      router.refresh();
    } catch {
      setSaveError("네트워크 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("이 게시글을 삭제하시겠습니까? 삭제 후 복구할 수 없습니다.")) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/incidents/${incident.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "삭제 중 오류가 발생했습니다.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      alert("네트워크 오류가 발생했습니다.");
    } finally {
      setDeleting(false);
    }
  }

  function handleCancel() {
    setForm({
      title: incident.title,
      lost_amount: incident.lost_amount,
      attack_vector: incident.attack_vector,
      attack_description: incident.attack_description ?? "",
      summary_kr: incident.summary_kr,
    });
    setSaveError(null);
    setEditing(false);
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* Breadcrumb */}
      <div className="mb-8 flex items-center gap-2 text-xs text-base-content/45">
        <a href="/" className="hover:text-base-content transition-colors">
          Incidents
        </a>
        <span>/</span>
        <span className="text-base-content/70 truncate max-w-xs">{incident.title}</span>
      </div>

      {/* Header */}
      <div className="mb-4">
        <div className="flex items-start justify-between gap-4 mb-1">
          {editMode ? (
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              className="input-minimal text-lg font-bold flex-1"
              placeholder="제목"
            />
          ) : (
            <h1 className="text-xl font-bold text-base-content leading-snug flex-1">
              {form.title}
            </h1>
          )}

          {/* Action buttons — 관리자만 */}
          {canManage && (
            <div className="flex items-center gap-2 shrink-0">
              {editing ? (
                <>
                  <button
                    onClick={handleCancel}
                    disabled={saving}
                    className="btn-outline-minimal text-xs px-3 py-1.5"
                  >
                    취소
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="btn-minimal text-xs px-3 py-1.5"
                  >
                    {saving ? (
                      <>
                        <span className="inline-block w-3 h-3 border border-primary-content border-t-transparent rounded-full animate-spin" />
                        저장 중...
                      </>
                    ) : (
                      "저장"
                    )}
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleDelete}
                    disabled={deleting}
                    className="text-xs px-3 py-1.5 border border-error/35 text-error hover:border-error/60 hover:bg-error/10 transition-colors disabled:opacity-50"
                  >
                    {deleting ? "삭제 중..." : "삭제"}
                  </button>
                  <button
                    onClick={() => setEditing(true)}
                    className="btn-outline-minimal text-xs px-3 py-1.5"
                  >
                    수정
                  </button>
                </>
              )}
            </div>
          )}
        </div>
        <p className="text-xs text-base-content/45">{formatDate(incident.created_at)}</p>
      </div>

      {/* Meta */}
      <div className="mb-6 pb-6 border-b border-base-300">
        {editMode ? (
          <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
            <div className="flex items-center gap-2">
              <label className="text-xs text-base-content/60 uppercase tracking-wider w-20 shrink-0">카테고리</label>
              <input
                list="attack-vector-suggestions"
                name="attack_vector"
                value={form.attack_vector}
                onChange={handleChange}
                placeholder="DB 카테고리 선택 또는 입력"
                className="input-minimal text-xs py-1 w-52"
              />
              <datalist id="attack-vector-suggestions">
                {categories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-base-content/60 uppercase tracking-wider w-20 shrink-0">취약점 세부 설명</label>
              <input
                name="attack_description"
                value={form.attack_description}
                onChange={handleChange}
                placeholder="AI가 분석한 공격 기법 설명"
                className="input-minimal text-xs py-1 w-80"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-base-content/60 uppercase tracking-wider w-20 shrink-0">피해액</label>
              <input
                name="lost_amount"
                value={form.lost_amount}
                onChange={handleChange}
                className="input-minimal text-xs py-1 w-32"
                placeholder="예: $4.8M"
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              {form.attack_vector ? (
                <CategoryBadge name={form.attack_vector} />
              ) : (
                <span className="text-xs text-base-content/45 italic border border-dashed border-base-300 px-2 py-0.5">
                  카테고리 미분류
                </span>
              )}
              <span className="text-xs text-base-content/45 border-l border-base-300 pl-3">
                {incident.source}
              </span>
              {form.lost_amount && (
                <span className="amount-danger text-xs border-l border-base-300 pl-3">
                  {form.lost_amount}
                </span>
              )}
            </div>
            {form.attack_description && (
              <p className="text-xs text-base-content/65 mt-0.5">{form.attack_description}</p>
            )}
          </div>
        )}

      </div>

      {/* Error */}
      {saveError && (
        <div className="mb-4 p-3 border border-error/40 bg-error/10 text-sm text-error">
          {saveError}
        </div>
      )}

      {/* Body */}
      {editMode ? (
        <div>
          <label className="block text-xs font-medium text-base-content/60 uppercase tracking-wider mb-2">
            본문 (마크다운 지원)
          </label>
          <textarea
            name="summary_kr"
            value={form.summary_kr}
            onChange={handleChange}
            rows={24}
            className="input-minimal font-mono text-sm leading-relaxed resize-y"
            placeholder="## 1. 핵심 원인&#10;...&#10;&#10;## 2. 공격 시나리오&#10;...&#10;&#10;## 3. 피해 규모 및 사후 대응&#10;..."
          />
          <p className="mt-1.5 text-xs text-base-content/45">
            ## 헤더, **굵게**, `코드`, - 목록 등 마크다운 문법을 사용할 수 있습니다.
          </p>
        </div>
      ) : (
        <div
          className="prose prose-sm max-w-none dark:prose-invert
          prose-headings:font-semibold prose-headings:tracking-tight
          prose-h2:text-sm prose-h2:uppercase prose-h2:tracking-wider prose-h2:mt-8 prose-h2:mb-3
          prose-p:leading-relaxed prose-p:text-base-content/80 dark:prose-p:text-base-content/85
          prose-strong:text-base-content
          prose-code:text-accent prose-code:bg-base-200 prose-code:px-1 prose-code:rounded
          prose-li:text-base-content/80 dark:prose-li:text-base-content/85
          prose-a:text-accent prose-a:no-underline hover:prose-a:underline">
          <ReactMarkdown>{form.summary_kr}</ReactMarkdown>
        </div>
      )}

      {/* Token usage & cost */}
      {incident.tokens_input != null && (
        <div className="mt-8 pt-5 border-t border-base-200">
          <p className="text-xs text-base-content/45 uppercase tracking-wider mb-2">AI 사용량</p>
          <div className="flex flex-wrap gap-4 text-xs text-base-content/65">
            <span>
              입력{" "}
              <span className="font-mono text-base-content/90">
                {incident.tokens_input.toLocaleString()}
              </span>{" "}
              토큰
            </span>
            <span>
              출력{" "}
              <span className="font-mono text-base-content/90">
                {incident.tokens_output?.toLocaleString()}
              </span>{" "}
              토큰
            </span>
            {incident.cost_usd != null && (
              <span>
                비용{" "}
                <span className="font-mono text-base-content/90">
                  ${incident.cost_usd.toFixed(4)}
                </span>
                {" "}
                <span className="text-base-content/45">
                  (≈ ₩{Math.ceil(incident.cost_usd * 1380).toLocaleString()})
                </span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Source link */}
      <div className="mt-6 pt-5 border-t border-base-300">
        <p className="text-xs text-base-content/45 mb-1 uppercase tracking-wider">원문 출처</p>
        <a
          href={incident.original_url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-accent hover:underline break-all"
        >
          {incident.original_url}
        </a>
      </div>
    </div>
  );
}
