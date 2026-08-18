// components/KpiCard.tsx
import { LucideIcon } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  trend?: string;
  trendPositive?: boolean;
}

export default function KpiCard({
  label,
  value,
  icon: Icon,
  trend,
  trendPositive = true,
}: KpiCardProps) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{label}</p>
        <Icon className="h-4 w-4 text-accent" />
      </div>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
      {trend && (
        <p
          className={`mt-1 text-xs ${
            trendPositive ? "text-green-400" : "text-red-400"
          }`}
        >
          {trend}
        </p>
      )}
    </div>
  );
}
