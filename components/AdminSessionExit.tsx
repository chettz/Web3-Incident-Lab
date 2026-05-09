"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

/** 관리자 로그인 시에만 표시. 비상구(퇴출) 아이콘으로 세션 종료 */
export default function AdminSessionExit() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const onLogout = useCallback(async () => {
    setBusy(true);
    try {
      await fetch("/api/admin-auth", { method: "DELETE" });
      router.push("/admin-login");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }, [router]);

  return (
    <button
      type="button"
      onClick={() => void onLogout()}
      disabled={busy}
      aria-label="관리자 로그아웃"
      title="로그아웃"
      className="shrink-0 flex h-7 w-7 items-center justify-center rounded-md border border-base-300
        text-base-content/65 hover:text-error hover:border-error/50 hover:bg-error/5
        transition-colors duration-200
        disabled:opacity-50 disabled:pointer-events-none
        focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2
        focus-visible:ring-offset-base-100"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <line x1="12" y1="12" x2="21" y2="12" />
        <polyline points="18 9 21 12 18 15" />
      </svg>
    </button>
  );
}
