import type { Incident } from "@/lib/types";

/** 타임라인 축 날짜(사고일 우선, 없으면 등록일) */
export function formatIncidentTimelineDate(incident: Incident): string {
  const raw = incident.incident_date?.trim() || incident.created_at;
  try {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}
