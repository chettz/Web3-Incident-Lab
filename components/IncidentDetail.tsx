"use client";

import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import type { Incident } from "@/lib/types";
import { INCIDENT_DELETE_CONFIRM } from "@/lib/incident-constants";
import CategoryBadge from "@/components/CategoryBadge";
import IncidentTitle from "@/components/IncidentTitle";
import IncidentMarkdownEditor from "@/components/IncidentMarkdownEditor";
import {
  incidentFormDraftKey,
  parseIncidentFormDraft,
  STACKEDIT_RESUME_EDIT_KEY,
} from "@/lib/incident-edit-storage";

interface Props {
  incident: Incident;
  categories: string[];
  /** 관리자 세션 있음 또는 ADMIN 미설정(개발) */
  canManage: boolean;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const formatted = d.toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  // 서버(Node ICU)와 브라우저 ICU가 같은 ko-KR이라도 "오후" vs "PM"처럼 달라져 hydration 불일치가 남
  return formatted.replace(/\bAM\b/gi, "오전").replace(/\bPM\b/gi, "오후");
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path d="M7 10l5 5 5-5H7z" />
    </svg>
  );
}

function KebabVerticalIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <circle cx="12" cy="5" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="12" cy="19" r="2" />
    </svg>
  );
}

/** DB 카테고리 목록에서 선택; 입력으로 필터·직접 입력 가능 */
function CategorySelectCombo({
  id,
  value,
  categories,
  onChange,
  placeholder,
}: {
  id: string;
  value: string;
  categories: string[];
  onChange: (next: string) => void;
  placeholder: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleDocDown(e: MouseEvent) {
      if (wrapRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", handleDocDown);
    return () => document.removeEventListener("mousedown", handleDocDown);
  }, []);

  // 드롭다운에는 항상 DB 전체 목록을 보여준다.
  // (입력값 전체로 c.includes(q)를 하면, 저장값이 길거나 다른 카테고리명이면 목록이 비거나 하나만 남음)
  const listItems = categories;

  function pick(cat: string) {
    onChange(cat);
    setOpen(false);
  }

  return (
    <div ref={wrapRef} className="relative group">
      <input
        id={id}
        name="attack_vector"
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        className="input-minimal text-sm py-1.5 w-full pr-8"
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label="카테고리 목록 열기"
        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-base-content/50 opacity-0 group-hover:opacity-100 transition-opacity hover:text-base-content"
        onMouseDown={(e) => {
          e.preventDefault();
          setOpen((o) => !o);
        }}
      >
        <ChevronDownIcon />
      </button>
      {open && (
        <ul
          className="absolute z-30 mt-0.5 left-0 right-0 max-h-48 overflow-y-auto border border-base-300 bg-base-100 py-1 shadow-sm"
          role="listbox"
        >
          {listItems.length === 0 ? (
            <li className="px-2.5 py-1.5 text-sm text-base-content/45">등록된 카테고리가 없습니다.</li>
          ) : (
            listItems.map((cat) => (
              <li key={cat} role="option" aria-selected={value === cat}>
                <button
                  type="button"
                  className="w-full text-left px-2.5 py-1.5 text-sm text-base-content hover:bg-base-200 transition-colors"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(cat);
                  }}
                >
                  {cat}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

export default function IncidentDetail({ incident, categories, canManage }: Props) {
  const router = useRouter();

  const [form, setForm] = useState(() => ({
    title: incident.title,
    lost_amount: incident.lost_amount,
    attack_vector: incident.attack_vector,
    attack_description: incident.attack_description ?? "",
    summary_kr: incident.summary_kr,
  }));

  const [editing, setEditing] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [postMenuOpen, setPostMenuOpen] = useState(false);
  const postMenuRef = useRef<HTMLDivElement>(null);

  const editMode = canManage && editing;

  useEffect(() => {
    if (!canManage) setEditing(false);
  }, [canManage]);

  useEffect(() => {
    if (editing) setPostMenuOpen(false);
  }, [editing]);

  useEffect(() => {
    if (!postMenuOpen) return;
    function handleDocDown(e: MouseEvent) {
      if (postMenuRef.current?.contains(e.target as Node)) return;
      setPostMenuOpen(false);
    }
    document.addEventListener("mousedown", handleDocDown);
    return () => document.removeEventListener("mousedown", handleDocDown);
  }, [postMenuOpen]);

  useEffect(() => {
    if (!canManage) return;

    try {
      const resumeId = sessionStorage.getItem(STACKEDIT_RESUME_EDIT_KEY);
      if (resumeId !== incident.id) return;

      const raw = sessionStorage.getItem(incidentFormDraftKey(incident.id));
      if (raw) {
        const parsed = parseIncidentFormDraft(raw);
        if (parsed) setForm(parsed);
      }
      setEditing(true);
    } catch {
      /* noop */
    }

    const t = window.setTimeout(() => {
      try {
        if (
          sessionStorage.getItem(STACKEDIT_RESUME_EDIT_KEY) !== incident.id
        ) {
          return;
        }
        sessionStorage.removeItem(STACKEDIT_RESUME_EDIT_KEY);
        sessionStorage.removeItem(incidentFormDraftKey(incident.id));
      } catch {
        /* noop */
      }
    }, 0);

    return () => window.clearTimeout(t);
  }, [canManage, incident.id]);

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
    if (!window.confirm(INCIDENT_DELETE_CONFIRM)) return;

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
      <nav
        aria-label="Breadcrumb"
        className="mb-8 flex items-center gap-2 text-sm text-base-content/45"
      >
        <Link href="/" className="hover:text-base-content transition-colors">
          Incidents
        </Link>
        <span aria-hidden>/</span>
        <IncidentTitle
          as="span"
          title={form.title}
          lostAmount={form.lost_amount}
          className="text-base-content/70 truncate max-w-xs"
        />
      </nav>

      <article>
        <header className="mb-4">
          <div className="flex items-start justify-between gap-4 mb-1">
          {editMode ? (
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              className="input-minimal text-xl font-bold flex-1"
              placeholder="제목"
            />
          ) : (
            <IncidentTitle
              as="h1"
              title={form.title}
              lostAmount={form.lost_amount}
              className="text-2xl font-bold text-base-content leading-snug flex-1"
            />
          )}

          {/* Action buttons — 관리자만 */}
          {canManage && (
            <div className="flex items-center gap-2 shrink-0">
              {editing ? (
                <>
                  <button
                    onClick={handleCancel}
                    disabled={saving}
                    className="btn-outline-minimal text-sm px-3 py-1.5"
                  >
                    취소
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="btn-minimal text-sm px-3 py-1.5"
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
                <div ref={postMenuRef} className="relative shrink-0">
                  <button
                    type="button"
                    aria-label="게시글 메뉴"
                    aria-expanded={postMenuOpen}
                    aria-haspopup="true"
                    onClick={() => setPostMenuOpen((o) => !o)}
                    className="p-1.5 rounded border border-transparent text-base-content/60 hover:text-base-content hover:bg-base-200 hover:border-base-300 transition-colors"
                  >
                    <KebabVerticalIcon />
                  </button>
                  {postMenuOpen && (
                    <div
                      className="absolute right-0 top-full mt-0.5 z-40 inline-block border border-base-300 bg-base-100 p-0 shadow-sm"
                      role="menu"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        className="block w-fit whitespace-nowrap px-3 py-2 text-left text-xs text-base-content hover:bg-base-300 transition-colors"
                        onClick={() => {
                          setPostMenuOpen(false);
                          setEditing(true);
                        }}
                      >
                        수정
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={deleting}
                        className="block w-fit whitespace-nowrap px-3 py-2 text-left text-xs text-error hover:bg-error/10 transition-colors disabled:opacity-50"
                        onClick={() => {
                          setPostMenuOpen(false);
                          void handleDelete();
                        }}
                      >
                        {deleting ? "삭제 중…" : "삭제"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        <p className="text-sm text-base-content/45">{formatDate(incident.created_at)}</p>
      </header>

      {/* Meta */}
      <div className="mb-6 pb-6 border-b border-base-300">
        {editMode ? (
          <div className="flex flex-col gap-3">
            <div>
              <label
                htmlFor="edit-attack-vector"
                className="block text-sm font-bold text-base-content/60 uppercase tracking-wider mb-1.5"
              >
                카테고리
              </label>
              <CategorySelectCombo
                id="edit-attack-vector"
                value={form.attack_vector}
                categories={categories}
                onChange={(attack_vector) => setForm((prev) => ({ ...prev, attack_vector }))}
                placeholder="DB 카테고리 선택 또는 입력"
              />
            </div>
            <div>
              <label
                htmlFor="edit-attack-description"
                className="block text-sm font-bold text-base-content/60 uppercase tracking-wider mb-1.5"
              >
                취약점 세부 설명
              </label>
              <input
                id="edit-attack-description"
                name="attack_description"
                value={form.attack_description}
                onChange={handleChange}
                placeholder="AI가 분석한 공격 기법 설명"
                className="input-minimal text-sm py-1.5 w-full"
              />
            </div>
            <div>
              <label
                htmlFor="edit-lost-amount"
                className="block text-sm font-bold text-base-content/60 uppercase tracking-wider mb-1.5"
              >
                피해액
              </label>
              <input
                id="edit-lost-amount"
                name="lost_amount"
                value={form.lost_amount}
                onChange={handleChange}
                className="input-minimal text-sm py-1.5 w-full"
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
                <span className="text-sm text-base-content/45 italic border border-dashed border-base-300 px-2 py-0.5">
                  카테고리 미분류
                </span>
              )}
            </div>
            {form.attack_description && (
              <p className="text-sm text-base-content/75 dark:text-base-content/65 mt-0.5">{form.attack_description}</p>
            )}
          </div>
        )}

      </div>

      {/* Error */}
      {saveError && (
        <div className="mb-4 p-3 border border-error/40 bg-error/10 text-base text-error">
          {saveError}
        </div>
      )}

      {/* Body */}
      {editMode ? (
        <div>
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 mb-2">
            <label
              id="incident-body-label"
              className="block text-sm font-medium text-base-content/60 uppercase tracking-wider min-w-[8rem]"
            >
              본문 (마크다운)
            </label>
            <button
              type="button"
              className="btn-minimal whitespace-nowrap shrink-0 ml-auto"
              onClick={() => {
                try {
                  sessionStorage.setItem(
                    incidentFormDraftKey(incident.id),
                    JSON.stringify(form),
                  );
                  router.push(`/incidents/${incident.id}/markdown-edit`);
                } catch {
                  alert("브라우저 저장소에 접근하지 못했습니다.");
                }
              }}
            >
              StackEdit에서 편집
            </button>
          </div>
          <IncidentMarkdownEditor
            value={form.summary_kr}
            onChange={(next) =>
              setForm((prev) => ({ ...prev, summary_kr: next }))
            }
            placeholder={`## 1. 핵심 원인\n...\n\n## 2. 공격 시나리오\n...\n\n## 3. 피해 규모 및 사후 대응\n...`}
          />
        </div>
      ) : (
        <div
          className="prose prose-base max-w-none font-sans dark:prose-invert
          prose-headings:font-bold prose-headings:text-lg prose-headings:uppercase prose-headings:tracking-wider prose-headings:mt-6 prose-headings:mb-2
          prose-p:leading-relaxed prose-p:text-base-content dark:prose-p:text-base-content/85
          prose-strong:text-base-content
          prose-code:text-accent prose-code:bg-base-200 prose-code:px-1 prose-code:rounded
          prose-li:text-base-content dark:prose-li:text-base-content/85
          prose-a:text-accent prose-a:no-underline hover:prose-a:underline">
          <ReactMarkdown
            components={{
              a: ({ href, children, ...props }) => {
                const external = href?.startsWith("http://") || href?.startsWith("https://");
                return (
                  <a
                    href={href}
                    {...props}
                    {...(external
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    {children}
                  </a>
                );
              },
            }}>
            {form.summary_kr}
          </ReactMarkdown>
        </div>
      )}

      {/* Token usage & cost */}
      {incident.tokens_input != null && (
        <div className="mt-8 pt-5 border-t border-base-200">
          <p className="text-sm text-base-content/45 uppercase tracking-wider mb-2">AI 사용량</p>
          <div className="flex flex-wrap gap-4 text-sm text-base-content/65">
            <span>
              입력{" "}
              <span className="font-mono text-sm text-base-content/90">
                {incident.tokens_input.toLocaleString()}
              </span>{" "}
              토큰
            </span>
            <span>
              출력{" "}
              <span className="font-mono text-sm text-base-content/90">
                {incident.tokens_output?.toLocaleString()}
              </span>{" "}
              토큰
            </span>
            {incident.cost_usd != null && (
              <span>
                비용{" "}
                <span className="font-mono text-sm text-base-content/90">
                  ${incident.cost_usd.toFixed(4)}
                </span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Source link */}
      <div className="mt-6 pt-5 border-t border-base-300">
        <p className="text-sm text-base-content/45 mb-1 uppercase tracking-wider">원문 출처</p>
        <a
          href={incident.original_url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-base text-accent hover:underline break-all"
        >
          {incident.original_url}
        </a>
      </div>
      </article>
    </div>
  );
}
