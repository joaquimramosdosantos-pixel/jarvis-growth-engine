// app/api/metrics/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { analyzeMetrics } from "@jarvis/ai-core";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const organizationId = searchParams.get("organizationId");
  const days = Number(searchParams.get("days") || 30);

  const sinceDate = new Date();
  sinceDate.setDate(sinceDate.getDate() - days);
  const sinceIso = sinceDate.toISOString();

  try {
    // 1. Leads do período
    let leadsQuery = supabaseAdmin
      .from("leads")
      .select("id, pipeline_stage, created_at")
      .gte("created_at", sinceIso);
    if (organizationId) leadsQuery = leadsQuery.eq("organization_id", organizationId);
    const { data: leads, error: leadsError } = await leadsQuery;
    if (leadsError) throw leadsError;

    const totalLeads = leads?.length || 0;
    const wonLeads = leads?.filter((l) => l.pipeline_stage === "won").length || 0;
    const leadIds = leads?.map((l) => l.id) || [];

    // 2. Pagamentos confirmados vinculados a esses leads (receita real)
    let revenue = 0;
    let paidCount = 0;
    if (leadIds.length > 0) {
      const { data: payments, error: paymentsError } = await supabaseAdmin
        .from("payments")
        .select("amount, status, lead_id")
        .in("lead_id", leadIds)
        .eq("status", "paid");
      if (paymentsError) throw paymentsError;

      revenue = (payments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
      paidCount = payments?.length || 0;
    }

    // 3. Investimento em campanhas do período (spend)
    let campaignsQuery = supabaseAdmin.from("campaigns").select("id");
    if (organizationId) campaignsQuery = campaignsQuery.eq("organization_id", organizationId);
    const { data: campaigns } = await campaignsQuery;
    const campaignIds = campaigns?.map((c) => c.id) || [];

    let totalSpend = 0;
    if (campaignIds.length > 0) {
      const { data: campaignMetrics } = await supabaseAdmin
        .from("campaign_metrics")
        .select("spend, date")
        .in("campaign_id", campaignIds)
        .gte("date", sinceIso.slice(0, 10));

      totalSpend = (campaignMetrics || []).reduce(
        (sum, m) => sum + Number(m.spend || 0),
        0
      );
    }

    // 4. Cálculos finais
    const conversionRate = totalLeads > 0 ? (wonLeads / totalLeads) * 100 : 0;
    const cac = paidCount > 0 ? totalSpend / paidCount : null;
    const ltv = paidCount > 0 ? revenue / paidCount : null;
    const roi = totalSpend > 0 ? ((revenue - totalSpend) / totalSpend) * 100 : null;

    const metricsSnapshot = {
      periodDays: days,
      totalLeads,
      wonLeads,
      conversionRate: Math.round(conversionRate * 10) / 10,
      revenue,
      totalSpend,
      cac: cac !== null ? Math.round(cac * 100) / 100 : null,
      ltv: ltv !== null ? Math.round(ltv * 100) / 100 : null,
      roi: roi !== null ? Math.round(roi * 10) / 10 : null,
    };

    // Analytics Agent interpreta os números e sugere ações (best-effort —
    // se ANTHROPIC_API_KEY não estiver configurada, os números ainda são retornados)
    let insights: string | null = null;
    try {
      const analysis = await analyzeMetrics(metricsSnapshot);
      if (analysis.success) insights = analysis.insights || null;
    } catch {
      // insights são complementares, não bloqueiam a resposta
    }

    return NextResponse.json({
      ...metricsSnapshot,
      insights,
      note:
        totalSpend === 0
          ? "Sem dados de investimento em campaign_metrics — CAC/ROI não podem ser calculados ainda. Registre o spend diário das campanhas para habilitar esses cálculos."
          : null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
