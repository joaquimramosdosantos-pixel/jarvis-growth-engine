// lib/types.ts

export interface Campaign {
  id: string;
  organization_id: string | null;
  name: string;
  objective: string | null;
  channels: string[];
  status: "draft" | "active" | "paused" | "completed";
  start_date: string | null;
  end_date: string | null;
  budget: number;
  created_at: string;
}

export interface ContentCalendarItem {
  id: string;
  campaign_id: string;
  scheduled_date: string;
  channel: string;
  content_type: string;
  content_brief: string | null;
  generated_content: { text?: string; visualBrief?: string } | null;
  status: "planned" | "in_progress" | "published" | "scheduled" | "failed";
  created_at: string;
}
