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
}

export type IncidentInsert = Omit<Incident, "id" | "created_at">;
