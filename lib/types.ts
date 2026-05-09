export type AttackVector = string;

export interface Incident {
  id: string;
  original_url: string;
  source: "X" | "Website";
  title: string;
  incident_date?: string | null;
  lost_amount: string;
  attack_vector: AttackVector;
  attack_description?: string | null;
  summary_kr: string;
  created_at: string;
  tokens_input?: number;
  tokens_output?: number;
  cost_usd?: number;
  /** true면 비관리자에게 목록·상세 미표시, 관리자 목록에서는 흐리게 표시 */
  hidden?: boolean;
}

export type IncidentInsert = Omit<Incident, "id" | "created_at">;
