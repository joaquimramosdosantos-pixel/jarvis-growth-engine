// app/page.tsx
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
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

export default function SalesCrmPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .neq("pipeline_stage", "lost")
        .order("created_at", { ascending: false });

      if (error) {
        setError("Não foi possível carregar os leads. Verifique a configuração do Supabase.");
      } else {
        setLeads(data || []);
      }
      setLoading(false);
    }
    load();
  }, []);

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
