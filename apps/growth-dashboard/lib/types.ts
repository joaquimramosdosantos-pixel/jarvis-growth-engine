// lib/types.ts

export interface DashboardKpis {
  totalLeads: number;
  qualifiedLeads: number;
  wonDeals: number;
  revenue: number;
  cac: number | null;
  conversionRate: number;
}

export interface Lead {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  source: string;
  score: number;
  score_tier: "cold" | "warm" | "hot";
  pipeline_stage:
    | "new"
    | "qualifying"
    | "qualified"
    | "demo"
    | "proposal"
    | "negotiation"
    | "won"
    | "lost";
  created_at: string;
}

export interface Campaign {
  id: string;
  name: string;
  objective: string | null;
  channels: string[];
  status: "draft" | "active" | "paused" | "completed";
  budget: number;
}
