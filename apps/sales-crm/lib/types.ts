// lib/types.ts

export type PipelineStage =
  | "new"
  | "qualifying"
  | "qualified"
  | "demo"
  | "proposal"
  | "negotiation"
  | "won"
  | "lost";

export interface Lead {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  source: string;
  score: number;
  score_tier: "cold" | "warm" | "hot";
  pipeline_stage: PipelineStage;
  created_at: string;
}

export interface LeadInteraction {
  id: string;
  lead_id: string;
  channel: "email" | "whatsapp" | "call" | "system";
  direction: "inbound" | "outbound";
  message: string;
  agent: string | null;
  created_at: string;
}

export interface Proposal {
  id: string;
  lead_id: string;
  plan_name: string | null;
  price: number | null;
  payment_link: string | null;
  status: "draft" | "sent" | "viewed" | "accepted" | "rejected" | "expired";
  created_at: string;
}
