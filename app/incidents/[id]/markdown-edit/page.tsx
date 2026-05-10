"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { IncidentFormDraftSnapshot } from "@/lib/incident-edit-storage";
import {
  incidentFormDraftKey,
  parseIncidentFormDraft,
  STACKEDIT_RESUME_EDIT_KEY,
} from "@/lib/incident-edit-storage";
import {
  buildStackeditAppUrl,
  STACKEDIT_MESSAGE_ORIGIN,
} from "@/lib/stackedit-frame-url";

/** StackEdit iframe — postMessage `fileChange` 페이로드 */
function tryParseFileChange(
  raw: unknown,
): { content?: { text?: string } } | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as { type?: string; payload?: unknown };
  if (o.type !== "fileChange") return null;
  const p = o.payload;
  if (!p || typeof p !== "object") return null;
  return p as { content?: { text?: string } };
}

export default function IncidentMarkdownEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = typeof params?.id === "string" ? params.id : "";

  const [baseline, setBaseline] = useState<IncidentFormDraftSnapshot | null>(
    null,
  );
  const [markdown, setMarkdown] = useState("");

  useEffect(() => {
    if (!id || typeof window === "undefined") return;
    const raw = sessionStorage.getItem(incidentFormDraftKey(id));
    const form = raw ? parseIncidentFormDraft(raw) : null;
    if (!form) {
      router.replace(`/incidents/${id}`);
      return;
    }
    setBaseline(form);
    setMarkdown(form.summary_kr ?? "");
  }, [id, router]);

  const iframeSrc = useMemo(() => {
    if (!baseline || typeof window === "undefined") return "";
    const parentOrigin = `${window.location.protocol}//${window.location.host}`;
    return buildStackeditAppUrl({
      parentOrigin,
      fileName: "incident-summary.md",
      contentText: baseline.summary_kr,
    });
  }, [baseline]);

  useEffect(() => {
    function onMsg(event: MessageEvent) {
      if (event.origin !== STACKEDIT_MESSAGE_ORIGIN) return;
      const fc = tryParseFileChange(event.data);
      if (!fc?.content?.text || typeof fc.content.text !== "string") return;
      setMarkdown(fc.content.text);
    }
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  const goBackMerged = useCallback(
    (nextForm: IncidentFormDraftSnapshot) => {
      sessionStorage.setItem(
        incidentFormDraftKey(id),
        JSON.stringify(nextForm),
      );
      sessionStorage.setItem(STACKEDIT_RESUME_EDIT_KEY, id);
      router.push(`/incidents/${id}`);
    },
    [id, router],
  );

  if (!baseline || !iframeSrc) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 text-sm text-base-content/55">
        불러오는 중…
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col border-b border-base-300">
      <header className="shrink-0 border-b border-base-300 px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-base-100">
        <p className="text-xs uppercase tracking-wider text-base-content/50">
          StackEdit 편집 ·{" "}
          <Link
            href="https://github.com/benweet/stackedit"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline normal-case"
          >
            StackEdit
          </Link>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-outline-minimal text-xs py-2"
            onClick={() => goBackMerged(baseline)}
          >
            수정 취소 (변경 무시)
          </button>
          <button
            type="button"
            className="btn-minimal text-xs py-2"
            onClick={() =>
              goBackMerged({ ...baseline, summary_kr: markdown })
            }
          >
            반영 후 돌아가기
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1">
        <iframe
          title="StackEdit 마크다운 편집기"
          className="h-[calc(100dvh-7.5rem)] min-h-[50vh] w-full border-0 bg-base-200 lg:h-[calc(100dvh-6rem)]"
          src={iframeSrc}
          allow="clipboard-read; clipboard-write"
        />
      </div>

      <footer className="shrink-0 border-t border-base-300 px-4 py-2 text-[11px] leading-relaxed text-base-content/45">
        본 편집창은{" "}
        <span className="font-mono">stackedit.io</span>
        와 통신합니다. 초기값은 브라우저 URL 길이 제한으로 줄어들 수 있으므로 본문이
        매우 길면 인시던트 편집 화면의 마크다운 소스 입력란을 함께 사용해 주세요.
      </footer>
    </div>
  );
}
