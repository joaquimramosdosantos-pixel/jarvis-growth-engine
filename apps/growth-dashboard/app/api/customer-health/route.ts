// app/api/customer-health/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { assessCustomerHealth } from "@jarvis/ai-core";

/**
 * Retorna a saúde de cada cliente convertido (pipeline_stage = "won"),
 * avaliada pelo Customer Success Agent com base no histórico de interações.
 *
 * Pode ser chamado sob demanda pelo dashboard, ou agendado (mesmo padrão
 * do /api/cron/follow-ups) para monitoramento periódico.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const organizationId = searchParams.get("organizationId");

  try {
    let query = supabaseAdmin
      .from("leads")
      .select("id, name, updated_at")
      .eq("pipeline_stage", "won");
    if (organizationId) query = query.eq("organization_id", organizationId);

    const { data: wonLeads, error: leadsError } = await query;
    if (leadsError) throw leadsError;

    if (!wonLeads || wonLeads.length === 0) {
      return NextResponse.json({ customers: [] });
    }

    const customers = [];

    for (const lead of wonLeads) {
      const { data: interactions } = await supabaseAdmin
        .from("lead_interactions")
        .select("created_at")
        .eq("lead_id", lead.id)
        .order("created_at", { ascending: false });

      const interactionCount = interactions?.length || 0;
      const lastInteractionDate = interactions?.[0]?.created_at
        ? new Date(interactions[0].created_at)
        : new Date(lead.updated_at);

      const daysSinceLastInteraction = Math.floor(
        (Date.now() - lastInteractionDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      const daysSinceWon = Math.floor(
        (Date.now() - new Date(lead.updated_at).getTime()) / (1000 * 60 * 60 * 24)
      );

      const health = await assessCustomerHealth({
        leadName: lead.name,
        daysSinceWon,
        interactionCount,
        daysSinceLastInteraction,
      });

      customers.push({
        leadId: lead.id,
        name: lead.name,
        daysSinceWon,
        daysSinceLastInteraction,
        healthStatus: health.success ? health.healthStatus : null,
        recommendation: health.success ? health.recommendation : health.error,
      });
    }

    return NextResponse.json({ customers });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
