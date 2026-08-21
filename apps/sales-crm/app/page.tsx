// app/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { getMyProfile, getLeads } from "@jarvis/platform-data-client";
import { Lead, PipelineStage } from "@/lib/types";
import LeadCard from "@/components/LeadCard";
import AppSwitcher from "@/components/AppSwitcher";

const STAGES: { key: PipelineStage; label: string }[] = [
  { key: "new", label: "Novo" },
  { key: "qualifying", label: "Qualificando" },
  { key: "qualified", label: "Qualificado" },
  { key: "demo", label: "Demo" },
  { key: "proposal", label: "Proposta" },
  { key: "negotiation", label: "Negociação" },
  { key: "won", label: "Ganho" },
];

const CORE_URL = process.env.NEXT_PUBLIC_CORE_URL || "http://localhost:3000";

export default function SalesCrmPage() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        router.push("/login");
        return;
      }

      try {
        const { profile } = await getMyProfile(token);
        if (!profile.active_organization_id) {
          window.location.href = `${CORE_URL}/onboarding`;
          return;
        }

        const { leads: data } = await getLeads(token, profile.active_organization_id);
        setLeads((data || []).filter((l) => l.pipeline_stage !== "lost"));
      } catch {
        setError("Não foi possível carregar os leads. Verifique a configuração da Data API.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  return (
    <div className="min-h-screen bg-bg">
      <div className="border-b border-border">
        <div className="mx-auto max-w-7xl px-6 py-5 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-white">Sales CRM</h1>
            <p className="text-sm text-muted">Pipeline de leads, propostas e vendas</p>
          </div>
          <AppSwitcher current="sales-crm" />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-8">
        {error && (
          <div className="mb-6 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-400">
            ⚠️ {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-muted">Carregando pipeline...</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-7">
            {STAGES.map((stage) => {
              const stageLeads = leads.filter((l) => l.pipeline_stage === stage.key);
              return (
                <div key={stage.key} className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <p className="text-xs font-medium uppercase text-muted">
                      {stage.label}
                    </p>
                    <span className="text-xs text-muted">{stageLeads.length}</span>
                  </div>
                  <div className="space-y-2">
                    {stageLeads.map((lead) => (
                      <LeadCard key={lead.id} lead={lead} />
                    ))}
                    {stageLeads.length === 0 && (
                      <div className="rounded-lg border border-dashed border-border p-3 text-center text-xs text-muted">
                        Vazio
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
