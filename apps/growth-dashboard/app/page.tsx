// app/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Users, Target, DollarSign, TrendingUp } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { getMyProfile, getLeads } from "@jarvis/platform-data-client";
import { Lead } from "@/lib/types";
import KpiCard from "@/components/KpiCard";
import PipelineBoard from "@/components/PipelineBoard";
import AppSwitcher from "@/components/AppSwitcher";

interface RealMetrics {
  totalLeads: number;
  wonLeads: number;
  conversionRate: number;
  revenue: number;
  totalSpend: number;
  cac: number | null;
  ltv: number | null;
  roi: number | null;
  insights: string | null;
  note: string | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [metrics, setMetrics] = useState<RealMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  useEffect(() => {
    async function checkAuthAndOrg() {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        router.push("/login");
        return;
      }
      setAccessToken(token);

      // Organização ativa agora vem da Data API (jarvis-core), não de uma
      // consulta direta ao Supabase — nenhum app além do Core toca a
      // tabela `profiles` diretamente.
      try {
        const { profile } = await getMyProfile(token);
        if (!profile.active_organization_id) {
          router.push("/onboarding");
          return;
        }
        setOrganizationId(profile.active_organization_id);
        setCheckingAuth(false);
      } catch {
        router.push("/onboarding");
      }
    }
    checkAuthAndOrg();
  }, [router]);

  useEffect(() => {
    if (checkingAuth || !accessToken || !organizationId) return;

    async function loadLeads() {
      try {
        const { leads: data } = await getLeads(accessToken!, organizationId);
        setLeads(data || []);
      } catch (err) {
        setError("Não foi possível carregar os leads. Verifique a configuração da Data API.");
      } finally {
        setLoading(false);
      }
    }

    async function loadMetrics() {
      try {
        const res = await fetch(`/api/metrics?days=30&organizationId=${organizationId}`);
        const data = await res.json();
        if (res.ok) setMetrics(data);
      } catch {
        // métricas são complementares — falha aqui não bloqueia o resto do dashboard
      }
    }

    loadLeads();
    loadMetrics();
  }, [checkingAuth, accessToken, organizationId]);


  const qualifiedLeads = leads.filter((l) =>
    ["qualified", "demo", "proposal", "negotiation", "won"].includes(l.pipeline_stage)
  ).length;
  const wonDeals = leads.filter((l) => l.pipeline_stage === "won").length;
  const conversionRate = metrics
    ? metrics.conversionRate
    : leads.length
    ? Math.round((wonDeals / leads.length) * 100)
    : 0;

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <p className="text-sm text-muted">Verificando organização...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="border-b border-border">
        <div className="mx-auto max-w-7xl px-6 py-5 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-white">Growth Dashboard</h1>
            <p className="text-sm text-muted">
              Visão geral de marketing, vendas e retenção
            </p>
          </div>
          <AppSwitcher current="dashboard" />
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-8 px-6 py-8">
        {error && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-400">
            ⚠️ {error}
          </div>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard label="Total de Leads" value={String(leads.length)} icon={Users} />
          <KpiCard
            label="Leads Qualificados"
            value={String(qualifiedLeads)}
            icon={Target}
          />
          <KpiCard
            label="Vendas Fechadas"
            value={String(wonDeals)}
            icon={DollarSign}
          />
          <KpiCard
            label="Taxa de Conversão"
            value={`${conversionRate}%`}
            icon={TrendingUp}
          />
        </div>

        {/* CAC / LTV / ROI (últimos 30 dias) */}
        <div>
          <h2 className="mb-3 text-lg font-semibold text-white">
            Métricas de Vendas (últimos 30 dias)
          </h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiCard
              label="Receita"
              value={metrics ? `R$ ${metrics.revenue.toFixed(2)}` : "—"}
              icon={DollarSign}
            />
            <KpiCard
              label="CAC"
              value={metrics?.cac !== null && metrics ? `R$ ${metrics.cac.toFixed(2)}` : "—"}
              icon={Target}
            />
            <KpiCard
              label="LTV"
              value={metrics?.ltv !== null && metrics ? `R$ ${metrics.ltv.toFixed(2)}` : "—"}
              icon={TrendingUp}
            />
            <KpiCard
              label="ROI"
              value={metrics?.roi !== null && metrics ? `${metrics.roi.toFixed(1)}%` : "—"}
              icon={TrendingUp}
            />
          </div>
          {metrics?.note && (
            <p className="mt-2 text-xs text-muted">ℹ️ {metrics.note}</p>
          )}
          {metrics?.insights && (
            <div className="mt-3 rounded-lg border border-accent/30 bg-accent/5 p-4">
              <p className="text-xs font-medium uppercase text-accent">
                Recomendações (Analytics Agent)
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-white/80">
                {metrics.insights}
              </p>
            </div>
          )}
        </div>

        {/* Pipeline */}
        <div>
          <h2 className="mb-3 text-lg font-semibold text-white">
            Pipeline de Leads
          </h2>
          {loading ? (
            <p className="text-sm text-muted">Carregando...</p>
          ) : (
            <PipelineBoard leads={leads} />
          )}
        </div>

        {/* Últimos leads */}
        <div>
          <h2 className="mb-3 text-lg font-semibold text-white">
            Leads Recentes
          </h2>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface text-muted">
                <tr>
                  <th className="px-4 py-3">Nome</th>
                  <th className="px-4 py-3">Origem</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Estágio</th>
                </tr>
              </thead>
              <tbody>
                {leads.slice(0, 10).map((lead) => (
                  <tr key={lead.id} className="border-t border-border">
                    <td className="px-4 py-3 text-white">
                      {lead.name || lead.email || "—"}
                    </td>
                    <td className="px-4 py-3 text-muted">{lead.source}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-xs ${
                          lead.score_tier === "hot"
                            ? "bg-red-500/20 text-red-400"
                            : lead.score_tier === "warm"
                            ? "bg-amber-500/20 text-amber-400"
                            : "bg-blue-500/20 text-blue-400"
                        }`}
                      >
                        {lead.score}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted">{lead.pipeline_stage}</td>
                  </tr>
                ))}
                {!loading && leads.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-muted">
                      Nenhum lead ainda. Configure a captação para começar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
