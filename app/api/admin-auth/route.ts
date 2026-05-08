import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  computeAdminCookieValue,
  isAdminProtectionEnabled,
} from "@/lib/admin-auth";

const COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 14; // 14일

/**
 * 로그아웃: 쿠키 삭제는 클라이언트에서 같은 path로 요청해야 지워짐
 */
async function deleteSessionCookie(response: NextResponse): Promise<void> {
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    path: "/",
    maxAge: 0,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

async function setSessionCookie(response: NextResponse, sessionSecret: string): Promise<void> {
  const value = await computeAdminCookieValue(sessionSecret);
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value,
    httpOnly: true,
    path: "/",
    maxAge: COOKIE_MAX_AGE_SEC,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

/** POST 로그인, DELETE 로그아웃 */
export async function POST(req: NextRequest) {
  if (!isAdminProtectionEnabled()) {
    return NextResponse.json(
      { error: "서버에 ADMIN_PASSWORD / ADMIN_SESSION_SECRET 이 설정되어 있지 않습니다." },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const password = typeof body.password === "string" ? body.password : "";
  const expected = process.env.ADMIN_PASSWORD!;

  if (password !== expected) {
    return NextResponse.json({ error: "비밀번호가 일치하지 않습니다." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  await setSessionCookie(res, process.env.ADMIN_SESSION_SECRET!);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  await deleteSessionCookie(res);
  return res;
}
