import type { SupabaseClient } from "@supabase/supabase-js";
import type { Incident } from "@/lib/types";

export const TIMELINE_PAGE_SIZE = 15;

export async function fetchIncidentsPage(
  client: SupabaseClient,
  options: {
    limit: number;
    offset: number;
    attackVector?: string | null;
  }
): Promise<Incident[]> {
  let q = client.from("incidents").select("*");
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

export async function fetchIncidentCategoryStats(client: SupabaseClient): Promise<{
  total: number;
  categoryCounts: Record<string, number>;
  categories: string[];
}> {
  const { data, error } = await client.from("incidents").select("attack_vector");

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
  client: SupabaseClient
): Promise<Set<string>> {
  const { data, error } = await client.from("incidents").select("attack_vector");
  if (error || !data) return new Set();
  return new Set(
    data
      .map((row: { attack_vector: string | null }) => row.attack_vector)
      .filter((v): v is string => Boolean(v))
  );
}
