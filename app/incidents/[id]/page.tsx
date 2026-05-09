import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { unstable_cache } from "next/cache";
import { createClient as createSupabaseAnonClient } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";
import type { Incident } from "@/lib/types";
import IncidentDetail from "@/components/IncidentDetail";
import { ADMIN_COOKIE_NAME, hasAdminSession } from "@/lib/admin-auth";

interface Props {
  params: Promise<{ id: string }>;
}

async function getIncident(id: string, viewerCanManage: boolean): Promise<Incident | null> {
  const supabase = viewerCanManage ? createServiceClient() : await createClient();
  let q = supabase.from("incidents").select("*").eq("id", id);
  if (!viewerCanManage) {
    q = q.eq("hidden", false);
  }
  const { data, error } = await q.maybeSingle();

  if (error || !data) return null;
  return data as Incident;
}

/**
 * 카테고리 이름 목록 — 공개 SELECT만 하므로 anon 클라이언트 사용.
 * unstable_cache 안에서는 cookies() 기반 SSR createClient를 쓸 수 없음.
 */
const getCategoriesCached = unstable_cache(
  async () => {
    const supabase = createSupabaseAnonClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
    );
    const { data } = await supabase
      .from("attack_vector_categories")
      .select("name")
      .order("created_at", { ascending: true });
    return data?.map((d: { name: string }) => d.name) ?? [];
  },
  ["attack-vector-category-names"],
  { revalidate: 120 }
);

export default async function IncidentPage({ params }: Props) {
  const { id } = await params;
  const cookieStore = await cookies();
  const canManage = await hasAdminSession(
    cookieStore.get(ADMIN_COOKIE_NAME)?.value
  );
  const [incident, categories] = await Promise.all([
    getIncident(id, canManage),
    getCategoriesCached(),
  ]);

  if (!incident) notFound();

  return <IncidentDetail incident={incident} categories={categories} canManage={canManage} />;
}
