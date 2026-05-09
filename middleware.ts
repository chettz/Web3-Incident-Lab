import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/middleware";
import {
  isAdminProtectionEnabled,
  verifyAdminCookieFromRequest,
} from "@/lib/admin-auth";

function needsAdminProtection(request: NextRequest): boolean {
  const { pathname } = request.nextUrl;
  if (pathname === "/api/admin-auth") return false;
  if (pathname === "/admin-login") return false;
  if (pathname.startsWith("/ai-translate")) return true;
  if (pathname.startsWith("/api/fetch-incident")) return true;
  if (pathname.startsWith("/api/incidents/")) {
    const m = request.method;
    return m === "PATCH" || m === "DELETE";
  }
  return false;
}

function adminDeniedResponse(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/admin-login";
  url.searchParams.set("next", pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/admin") {
    const url = request.nextUrl.clone();
    url.pathname = "/ai-translate";
    return NextResponse.redirect(url);
  }

  if (isAdminProtectionEnabled() && needsAdminProtection(request)) {
    const secret = process.env.ADMIN_SESSION_SECRET!.trim();
    const ok = await verifyAdminCookieFromRequest(request, secret);
    if (!ok) {
      return adminDeniedResponse(request);
    }
  }
  return createClient(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
