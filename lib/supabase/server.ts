import { createClient } from "@supabase/supabase-js";

/**
 * Service role 클라이언트 — API 라우트(서버 전용)에서만 사용
 * RLS를 우회하여 insert/update 가능. 클라이언트에 절대 노출하지 말 것.
 */
export function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
