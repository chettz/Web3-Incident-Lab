import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";
import type { Incident } from "@/lib/types";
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
      <div>
        <div className="mb-10">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs text-base-content/45 uppercase tracking-widest">
              Incident Database
            </span>
          </div>
          <h1 className="text-2xl font-bold text-base-content mb-2">
            Web3 Security Incidents
          </h1>
          <p className="text-sm text-base-content/65 max-w-xl">
            Web3 해킹 사고를 AI가 한국어로 번역 및 요약합니다.
          </p>
        </div>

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
      </div>
    );
  }

  const incidents = await getIncidents(includeHidden);
  cleanupUnusedCategories().catch((err) => console.error("[cleanupUnusedCategories]", err));

  return (
    <div>
      <div className="mb-10">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs text-base-content/45 uppercase tracking-widest">
            Incident Database
          </span>
        </div>
        <h1 className="text-2xl font-bold text-base-content mb-2">
          Web3 Security Incidents
        </h1>
        <p className="text-sm text-base-content/65 max-w-xl">
          Web3 해킹 사고를 AI가 한국어로 번역 및 요약합니다. 총{" "}
          <strong className="text-base-content">{incidents.length}건</strong>의 해킹사고가
          수록되어 있습니다.
        </p>
      </div>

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
    </div>
  );
}
