/** StackEdit 페이지 ↔ 상세 편집 폼 왕복용 sessionStorage 키 */

export const STACKEDIT_RESUME_EDIT_KEY = "w3il:resume-edit-session";

export function incidentFormDraftKey(incidentId: string): string {
  return `w3il:incident-form-draft:${incidentId}`;
}

export type IncidentFormDraftSnapshot = {
  title: string;
  lost_amount: string;
  attack_vector: string;
  attack_description: string;
  summary_kr: string;
};

export function parseIncidentFormDraft(
  raw: string,
): IncidentFormDraftSnapshot | null {
  try {
    const o = JSON.parse(raw) as unknown;
    if (!o || typeof o !== "object") return null;
    const row = o as Record<string, unknown>;
    return {
      title: typeof row.title === "string" ? row.title : "",
      lost_amount: typeof row.lost_amount === "string" ? row.lost_amount : "",
      attack_vector:
        typeof row.attack_vector === "string" ? row.attack_vector : "",
      attack_description:
        typeof row.attack_description === "string"
          ? row.attack_description
          : "",
      summary_kr: typeof row.summary_kr === "string" ? row.summary_kr : "",
    };
  } catch {
    return null;
  }
}
