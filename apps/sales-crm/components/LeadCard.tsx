// components/LeadCard.tsx
import Link from "next/link";
import { Lead } from "@/lib/types";

const TIER_COLORS: Record<Lead["score_tier"], string> = {
  hot: "bg-red-500/20 text-red-400",
  warm: "bg-amber-500/20 text-amber-400",
  cold: "bg-blue-500/20 text-blue-400",
};

export default function LeadCard({ lead }: { lead: Lead }) {
  return (
    <Link
      href={`/leads/${lead.id}`}
      className="block rounded-lg border border-border bg-surface p-3 hover:border-primary transition-colors"
    >
      <p className="truncate text-sm font-medium text-white">
        {lead.name || lead.email || "Lead sem nome"}
      </p>
      <p className="truncate text-xs text-muted">{lead.email}</p>
      <div className="mt-2 flex items-center justify-between">
        <span className={`rounded px-2 py-0.5 text-xs ${TIER_COLORS[lead.score_tier]}`}>
          {lead.score} pts
        </span>
        <span className="text-xs text-muted">{lead.source}</span>
      </div>
    </Link>
  );
}
