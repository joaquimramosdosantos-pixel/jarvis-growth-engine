// app/api/ads/[campaignId]/optimize/route.ts
import { NextRequest, NextResponse } from "next/server";
import { optimizeCampaign } from "@jarvis/ai-core";
import { createAgentLogServer } from "@jarvis/platform-data-client";

export async function POST(
  req: NextRequest,
  { params: paramsPromise }: { params: Promise<{ campaignId: string }> }
) {
  const params = await paramsPromise;
  try {
    const result = await optimizeCampaign(params.campaignId);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    await createAgentLogServer({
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
