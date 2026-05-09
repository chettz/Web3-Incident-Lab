import { cookies } from "next/headers";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import type { Incident } from "@/lib/types";
import HomePageIntro from "@/components/HomePageIntro";
import IncidentList from "@/components/IncidentList";
import IncidentTimeline from "@/components/IncidentTimeline";
import { getIncidentHomeLayout } from "@/lib/incident-ui-config";
import {
  fetchIncidentsPage,
  fetchIncidentCategoryStats,
  fetchAttackVectorsInUse,
  TIMELINE_PAGE_SIZE,
} from "@/lib/incidents-query";
import { ADMIN_COOKIE_NAME, hasAdminSession } from "@/lib/admin-auth";

async function getIncidents(includeHidden: boolean): Promise<Incident[]> {
  const supabase = includeHidden ? createServiceClient() : await createClient();
  let q = supabase.from("incidents").select("*");
  if (!includeHidden) {
    q = q.eq("hidden", false);
  }
  const { data, error } = await q.order("created_at", { ascending: false });

  if (error) {
    console.error("[Supabase] Failed to fetch incidents:", error.message);
    return [];
  }

  return (data ?? []) as Incident[];
}

async function cleanupUnusedCategories(): Promise<void> {
  const supabase = createServiceClient();
  const used = await fetchAttackVectorsInUse(supabase, { includeHidden: true });
  const { data } = await supabase
    .from("attack_vector_categories")
    .select("name")
    .order("created_at", { ascending: true });

  const allCategories: string[] = data?.map((d: { name: string }) => d.name) ?? [];
  const empty = allCategories.filter((cat: string) => !used.has(cat));
  if (empty.length > 0) {
    await supabase.from("attack_vector_categories").delete().in("name", empty);
  }
}

export const revalidate = 60;

export default async function HomePage() {
  const cookieStore = await cookies();
  const canManage = await hasAdminSession(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
  const includeHidden = canManage;

  const layout = getIncidentHomeLayout();

  if (layout === "timeline") {
    const supabase = includeHidden ? createServiceClient() : await createClient();
    const [stats, initialItems] = await Promise.all([
      fetchIncidentCategoryStats(supabase, { includeHidden }),
      fetchIncidentsPage(supabase, {
        limit: TIMELINE_PAGE_SIZE,
        offset: 0,
        includeHidden,
      }),
    ]);
    cleanupUnusedCategories().catch((err) =>
      console.error("[cleanupUnusedCategories]", err)
    );

    return (
      <>
        <HomePageIntro />

        <div className="section-divider" />

        {stats.total === 0 ? (
          <div className="py-24 text-center">
            <p className="text-sm text-base-content/45 mb-4">
              아직 수집된 인시던트가 없습니다.
            </p>
          </div>
        ) : (
          <IncidentTimeline
            initialItems={initialItems}
            totalCount={stats.total}
            categories={stats.categories}
            categoryCounts={stats.categoryCounts}
            canManage={canManage}
          />
        )}
      </>
    );
  }

  const incidents = await getIncidents(includeHidden);
  cleanupUnusedCategories().catch((err) => console.error("[cleanupUnusedCategories]", err));

  return (
    <>
      <HomePageIntro totalCount={incidents.length} />

      <div className="section-divider" />

      {incidents.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-sm text-base-content/45 mb-4">
            아직 수집된 인시던트가 없습니다.
          </p>
        </div>
      ) : (
        <IncidentList incidents={incidents} canManage={canManage} />
      )}
    </>
  );
}
