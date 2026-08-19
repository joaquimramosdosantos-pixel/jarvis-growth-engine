// app/api/ads/create/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { planAndCreateAdCampaign } from "@jarvis/ai-core";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { campaignId, campaignName, objective, monthlyBudget, targetAudience } = body;

    if (!campaignName || !objective || !monthlyBudget) {
      return NextResponse.json(
        { error: "campaignName, objective e monthlyBudget são obrigatórios" },
        { status: 400 }
      );
    }

    const result = await planAndCreateAdCampaign({
      campaignName,
      objective,
      monthlyBudget,
      targetAudience,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    // Registra o plano/campanha vinculado à campanha interna, se informada
    if (campaignId) {
      await supabaseAdmin.from("agent_logs").insert({
        agent_role: "traffic-manager",
        event: "ad_campaign_created",
        metadata: {
          campaignId,
          metaCampaignId: result.metaCampaignId || null,
          metaObjective: result.metaObjective,
          dailyBudget: result.dailyBudget,
          reasoning: result.reasoning,
          creationError: result.error || null,
        },
      });
    }

    return NextResponse.json({
      success: true,
      metaObjective: result.metaObjective,
      dailyBudget: result.dailyBudget,
      reasoning: result.reasoning,
      metaCampaignId: result.metaCampaignId || null,
      creationError: result.error || null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
