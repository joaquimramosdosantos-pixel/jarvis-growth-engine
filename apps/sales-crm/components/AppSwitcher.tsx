// components/AppSwitcher.tsx
// Navegação entre os 4 apps do Jarvis Growth Engine. As URLs vêm de env vars
// (NEXT_PUBLIC_*_URL) para funcionar tanto em localhost (portas 3001-3004)
// quanto em produção (domínios separados na Vercel).

const APPS = [
  { key: "dashboard", label: "Dashboard", envVar: "NEXT_PUBLIC_DASHBOARD_URL", fallback: "http://localhost:3001" },
  { key: "sales-crm", label: "Sales CRM", envVar: "NEXT_PUBLIC_SALES_CRM_URL", fallback: "http://localhost:3002" },
  { key: "content-studio", label: "Content Studio", envVar: "NEXT_PUBLIC_CONTENT_STUDIO_URL", fallback: "http://localhost:3003" },
  { key: "campaign-manager", label: "Campaign Manager", envVar: "NEXT_PUBLIC_CAMPAIGN_MANAGER_URL", fallback: "http://localhost:3004" },
] as const;

function getAppUrl(envVar: string, fallback: string): string {
  // process.env.NEXT_PUBLIC_* é substituído em build-time pelo Next.js
  const value =
    envVar === "NEXT_PUBLIC_DASHBOARD_URL"
      ? process.env.NEXT_PUBLIC_DASHBOARD_URL
      : envVar === "NEXT_PUBLIC_SALES_CRM_URL"
      ? process.env.NEXT_PUBLIC_SALES_CRM_URL
      : envVar === "NEXT_PUBLIC_CONTENT_STUDIO_URL"
      ? process.env.NEXT_PUBLIC_CONTENT_STUDIO_URL
      : process.env.NEXT_PUBLIC_CAMPAIGN_MANAGER_URL;
  return value || fallback;
}

export default function AppSwitcher({ current }: { current: (typeof APPS)[number]["key"] }) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-surface p-1">
      {APPS.map((app) => {
        const isCurrent = app.key === current;
        const url = getAppUrl(app.envVar, app.fallback);
        return isCurrent ? (
          <span
            key={app.key}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white"
          >
            {app.label}
          </span>
        ) : (
          <a
            key={app.key}
            href={url}
            className="rounded-md px-3 py-1.5 text-xs text-muted hover:bg-bg hover:text-white transition-colors"
          >
            {app.label}
          </a>
        );
      })}
    </div>
  );
}
