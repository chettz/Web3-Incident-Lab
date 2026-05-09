import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/**
 * Service role 클라이언트 — API 라우트(서버 전용)에서만 사용
 * RLS를 우회하여 insert/update 가능. 클라이언트에 절대 노출하지 말 것.
 */
export function createServiceClient() {
  return createSupabaseJsClient(
    supabaseUrl,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

/**
 * Server Component / Route Handler용 — `cookies()` 기반 세션
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Component에서 setAll이 호출될 수 있음 — 무시해도 안전
        }
      },
    },
  });
}
