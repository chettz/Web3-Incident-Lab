/**
 * 관리자 구역 보호용. Edge(Middleware)와 Node(API Route) 공통 로직.
 * Web Crypto만 사용합니다.
 */

import type { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "web3_admin_session";

/** HMAC 입력 고정 문자열 — 시크릿과 함께 쿠키 값 결정에 사용 */
const ADMIN_COOKIE_PAYLOAD = "web3-security-news-admin-v1";

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  const bytes = new Uint8Array(sig);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function isAdminProtectionEnabled(): boolean {
  const pw = process.env.ADMIN_PASSWORD?.trim();
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  return Boolean(pw && secret);
}

export async function computeAdminCookieValue(sessionSecret: string): Promise<string> {
  return hmacSha256Hex(sessionSecret, ADMIN_COOKIE_PAYLOAD);
}

export async function verifyAdminSessionCookieValue(
  cookieValue: string | undefined,
  sessionSecret: string
): Promise<boolean> {
  if (!cookieValue) return false;
  const expected = await computeAdminCookieValue(sessionSecret);
  return timingSafeEqualStr(cookieValue, expected);
}

export async function verifyAdminCookieFromRequest(
  request: NextRequest,
  sessionSecret: string
): Promise<boolean> {
  const cookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionCookieValue(cookie, sessionSecret);
}

/**
 * 서버 컴포넌트에서 쿠키로 관리자 여부 판별.
 * ADMIN 미설정(보호 꺼짐)이면 true → 로컬에서 기존처럼 편집 UI 유지.
 */
export async function hasAdminSession(
  sessionCookieValue: string | undefined
): Promise<boolean> {
  if (!isAdminProtectionEnabled()) return true;
  const secret = process.env.ADMIN_SESSION_SECRET!.trim();
  return verifyAdminSessionCookieValue(sessionCookieValue, secret);
}

/**
 * 헤더의 “분석 등록” 네비: 로그인한 관리자에게만 표시.
 * ADMIN 미설정 시에는 링크를 숨김(직접 /ai-translate 접근).
 */
export async function shouldShowAdminNavLink(
  sessionCookieValue: string | undefined
): Promise<boolean> {
  if (!isAdminProtectionEnabled()) return false;
  const secret = process.env.ADMIN_SESSION_SECRET!.trim();
  return verifyAdminSessionCookieValue(sessionCookieValue, secret);
}
