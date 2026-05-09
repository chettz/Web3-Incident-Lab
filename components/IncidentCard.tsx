"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { Incident } from "@/lib/types";
import { getCategoryColor } from "@/lib/categoryColor";
import IncidentTitle from "@/components/IncidentTitle";

interface Props {
  incident: Incident;
  /** 타임라인 전용: 겉 패널이 테두리·배경을 담당할 때 내부는 링크+콘텐츠만 */
  embedInTimeline?: boolean;
  canManage?: boolean;
  onIncidentUpdated?: (patch: { id: string; hidden?: boolean }) => void;
  onIncidentRemoved?: (id: string) => void;
}

function CategoryBadge({ name }: { name: string }) {
  const { bg, text, border } = getCategoryColor(name);
  return (
    <span
      className="text-sm font-medium px-2 py-0.5 rounded-sm"
      style={{ backgroundColor: bg, color: text, border: `1px solid ${border}` }}
    >
      {name}
    </span>
  );
}

function IconEyeOff({ className }: { className?: string }) {
  return (
    <svg className={className} width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden>
      {/* 세로로 더 도드라진 아몬드형 눈 */}
      <path
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.5 12Q12 3 21.5 12Q12 21 2.5 12Z"
      />
      <circle cx="12" cy="12" r="3.3" stroke="currentColor" strokeWidth="2" />
      <path
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.4 3.3L4.6 20.7"
      />
    </svg>
  );
}

function IconEye({ className }: { className?: string }) {
  return (
    <svg className={className} width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.5 12Q12 3 21.5 12Q12 21 2.5 12Z"
      />
      <circle cx="12" cy="12" r="3.3" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function IconTrash({ className }: { className?: string }) {
  return (
    <svg className={className} width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M10 11v6M14 11v6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const detailHref = (id: string) => `/incidents/${id}`;

export default function IncidentCard({
  incident,
  embedInTimeline,
  canManage,
  onIncidentUpdated,
  onIncidentRemoved,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<"hide" | "delete" | null>(null);
  const hidden = incident.hidden === true;

  const patchHidden = useCallback(
    async (nextHidden: boolean) => {
      setBusy("hide");
      try {
        const res = await fetch(`/api/incidents/${incident.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ hidden: nextHidden }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          alert(data.error ?? "숨김 처리에 실패했습니다.");
          return;
        }
        onIncidentUpdated?.({ id: incident.id, hidden: nextHidden });
        if (!onIncidentUpdated) router.refresh();
      } finally {
        setBusy(null);
      }
    },
    [incident.id, onIncidentUpdated, router]
  );

  const confirmAndDelete = useCallback(() => {
    if (
      !window.confirm(
        "이 게시글을 삭제하시겠습니까? 삭제 후 복구할 수 없습니다."
      )
    ) {
      return;
    }
    setBusy("delete");
    void (async () => {
      try {
        const res = await fetch(`/api/incidents/${incident.id}`, { method: "DELETE" });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          alert(data.error ?? "삭제에 실패했습니다.");
          return;
        }
        onIncidentRemoved?.(incident.id);
        if (!onIncidentRemoved) router.refresh();
      } finally {
        setBusy(null);
      }
    })();
  }, [incident.id, onIncidentRemoved, router]);

  const articleClass =
    embedInTimeline
      ? "flex flex-col gap-3"
      : "card-minimal flex flex-col gap-3";

  const iconBtnBase =
    "inline-flex shrink-0 items-center justify-center p-1.5 border-0 bg-transparent rounded-md text-base-content/55 hover:text-base-content " +
    "transition-colors disabled:opacity-35 disabled:pointer-events-none " +
    "focus:outline-none focus-visible:text-base-content focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-base-100";

  return (
    <div
      className={`rounded-[inherit] overflow-hidden ${hidden ? "opacity-45" : ""}`}
    >
      <article className={articleClass}>
        <div className="flex min-w-0 w-full items-center gap-2">
          <Link
            prefetch
            href={detailHref(incident.id)}
            className="min-w-0 flex-1 block group rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-base-100"
          >
            <IncidentTitle
              as="h2"
              title={incident.title}
              lostAmount={incident.lost_amount}
              className="text-base font-semibold text-base-content leading-snug group-hover:text-accent transition-colors"
            />
          </Link>
          {canManage && (
            <div
              className="shrink-0 flex flex-row flex-nowrap items-center gap-0.5"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label={hidden ? "목록에 다시 표시" : "목록에서 숨기기"}
                title={hidden ? "다시 표시" : "숨기기"}
                disabled={busy !== null}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void patchHidden(!hidden);
                }}
                className={iconBtnBase}
              >
                {hidden ? <IconEye className="shrink-0 block" /> : <IconEyeOff className="shrink-0 block" />}
              </button>
              <button
                type="button"
                aria-label="게시글 삭제"
                title="삭제"
                disabled={busy !== null}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  confirmAndDelete();
                }}
                className={
                  iconBtnBase +
                  " text-error/70 hover:text-error focus-visible:ring-error"
                }
              >
                <IconTrash className="shrink-0 block" />
              </button>
            </div>
          )}
        </div>

        <Link
          prefetch
          href={detailHref(incident.id)}
          className="block group rounded-sm text-inherit no-underline -outline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-base-100"
        >
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {incident.attack_vector ? (
                <CategoryBadge name={incident.attack_vector} />
              ) : (
                <span className="text-sm text-base-content/45 dark:text-base-content/35 italic">미분류</span>
              )}
            </div>
            {incident.attack_description && (
              <p className="text-sm text-base-content/60 dark:text-base-content/45 leading-relaxed">
                {incident.attack_description}
              </p>
            )}
          </div>
        </Link>
      </article>
    </div>
  );
}
