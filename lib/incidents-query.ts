import type { SupabaseClient } from "@supabase/supabase-js";
import type { Incident } from "@/lib/types";

export const TIMELINE_PAGE_SIZE = 15;

export async function fetchIncidentsPage(
  client: SupabaseClient,
  options: {
    limit: number;
    offset: number;
    attackVector?: string | null;
    /** 관리자 등 숨긴 글 포함 조회 */
    includeHidden?: boolean;
  }
): Promise<Incident[]> {
  let q = client.from("incidents").select("*");
  if (!options.includeHidden) {
    q = q.eq("hidden", false);
  }
  const av = options.attackVector;
  if (av && av !== "all") {
    q = q.eq("attack_vector", av);
  }
  const { data, error } = await q
    .order("incident_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(options.offset, options.offset + options.limit - 1);

  if (error) {
    console.error("[fetchIncidentsPage]", error.message);
    return [];
  }
  return (data ?? []) as Incident[];
}

export async function fetchIncidentCategoryStats(
  client: SupabaseClient,
  options?: { includeHidden?: boolean }
): Promise<{
  total: number;
  categoryCounts: Record<string, number>;
  categories: string[];
}> {
  let q = client.from("incidents").select("attack_vector");
  if (!options?.includeHidden) {
    q = q.eq("hidden", false);
  }
  const { data, error } = await q;

  if (error || !data) {
    return { total: 0, categoryCounts: {}, categories: [] };
  }

  const categoryCounts: Record<string, number> = {};
  for (const row of data as { attack_vector: string | null }[]) {
    const v = row.attack_vector;
    if (!v) continue;
    categoryCounts[v] = (categoryCounts[v] ?? 0) + 1;
  }
  const categories = Object.keys(categoryCounts).sort();
  return { total: data.length, categoryCounts, categories };
}

export async function fetchAttackVectorsInUse(
  client: SupabaseClient,
  options?: { includeHidden?: boolean }
): Promise<Set<string>> {
  let q = client.from("incidents").select("attack_vector");
  if (!options?.includeHidden) {
    q = q.eq("hidden", false);
  }
  const { data, error } = await q;
  if (error || !data) return new Set();
  return new Set(
    data
      .map((row: { attack_vector: string | null }) => row.attack_vector)
      .filter((v): v is string => Boolean(v))
  );
}
