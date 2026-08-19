// app/api/ads/[campaignId]/optimize/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { optimizeCampaign } from "@jarvis/ai-core";

export async function POST(
  req: NextRequest,
  { params }: { params: { campaignId: string } }
) {
  try {
    const result = await optimizeCampaign(params.campaignId);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    await supabaseAdmin.from("agent_logs").insert({
      agent_role: "traffic-manager",
      event: "ad_campaign_optimized",
      metadata: {
        metaCampaignId: params.campaignId,
        action: result.action,
        actionApplied: result.actionApplied,
        reasoning: result.reasoning,
        insights: result.insights,
      },
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
