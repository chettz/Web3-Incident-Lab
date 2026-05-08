import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { fetchIncidentsPage, TIMELINE_PAGE_SIZE } from "@/lib/incidents-query";

/**
 * 타임라인 홈용 페이지네이션 (사고일 내림차순).
 * GET ?limit=&offset=&attack_vector=
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawLimit = parseInt(searchParams.get("limit") || String(TIMELINE_PAGE_SIZE), 10);
  const limit = Math.min(Math.max(Number.isFinite(rawLimit) ? rawLimit : TIMELINE_PAGE_SIZE, 1), 50);
  const rawOffset = parseInt(searchParams.get("offset") || "0", 10);
  const offset = Math.max(Number.isFinite(rawOffset) ? rawOffset : 0, 0);
  const attackVector = searchParams.get("attack_vector") || "all";

  const supabase = await createClient();
  const items = await fetchIncidentsPage(supabase, {
    limit,
    offset,
    attackVector: attackVector === "all" ? undefined : attackVector,
  });

  return NextResponse.json({
    items,
    hasMore: items.length === limit,
  });
}
