"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  redirectAfterLogin: string;
}

export default function LoginClient({ redirectAfterLogin }: Props) {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "로그인에 실패했습니다.");
        return;
      }
      const next = redirectAfterLogin.startsWith("/") ? redirectAfterLogin : "/ai-translate";
      router.push(next);
      router.refresh();
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto">
      <h1 className="text-xl font-bold text-base-content mb-2">관리자 로그인</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-base-content/60 uppercase tracking-wider mb-2">
            비밀번호
          </label>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-minimal w-full"
            placeholder=""
            disabled={loading}
          />
        </div>
        {error && (
          <p className="text-sm text-error">{error}</p>
        )}
        <button
          type="submit"
          disabled={loading || !password}
          className="btn-minimal w-full justify-center disabled:opacity-40"
        >
          {loading ? "확인 중…" : "로그인"}
        </button>
      </form>
    </div>
  );
}
