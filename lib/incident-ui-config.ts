/**
 * 인시던트 홈(/) 목록 UI 모드.
 * - classic: 기존 2열 그리드 + 서버에서 전체 목록 한 번에 로드
 * - timeline: 사고일(incident_date) 기준 타임라인 + 무한 스크롤
 *
 * `NEXT_PUBLIC_INCIDENT_HOME_LAYOUT=timeline` 로 활성화합니다.
 */
export type IncidentHomeLayoutMode = "classic" | "timeline";

export function getIncidentHomeLayout(): IncidentHomeLayoutMode {
  const v = process.env.NEXT_PUBLIC_INCIDENT_HOME_LAYOUT?.trim().toLowerCase();
  if (v === "timeline") return "timeline";
  return "classic";
}
