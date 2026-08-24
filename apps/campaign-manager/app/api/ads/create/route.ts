// app/api/ads/create/route.ts
import { NextRequest, NextResponse } from "next/server";
import { planAndCreateAdCampaign, planAndCreateTikTokAdCampaign } from "@jarvis/ai-core";
import { createAgentLogServer } from "@jarvis/platform-data-client";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { campaignId, campaignName, objective, monthlyBudget, targetAudience, platform } = body;

    if (!campaignName || !objective || !monthlyBudget) {
      return NextResponse.json(
        { error: "campaignName, objective e monthlyBudget são obrigatórios" },
        { status: 400 }
      );
    }

    const chosenPlatform = platform === "tiktok" ? "tiktok" : "meta"; // meta é o padrão

    if (chosenPlatform === "tiktok") {
      const result = await planAndCreateTikTokAdCampaign({
        campaignName,
        objective,
        monthlyBudget,
        targetAudience,
      });

      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 502 });
      }

      if (campaignId) {
        await createAgentLogServer({
          agent_role: "traffic-manager",
          event: "ad_campaign_created",
          metadata: {
            campaignId,
            platform: "tiktok",
            tiktokCampaignId: result.tiktokCampaignId || null,
            tiktokObjective: result.tiktokObjective,
            dailyBudget: result.dailyBudget,
            reasoning: result.reasoning,
            creationError: result.error || null,
          },
        });
      }

      return NextResponse.json({
        success: true,
        platform: "tiktok",
        tiktokObjective: result.tiktokObjective,
        dailyBudget: result.dailyBudget,
        reasoning: result.reasoning,
        tiktokCampaignId: result.tiktokCampaignId || null,
        creationError: result.error || null,
      });
    }

    // Meta (padrão)
    const result = await planAndCreateAdCampaign({
      campaignName,
      objective,
      monthlyBudget,
      targetAudience,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    if (campaignId) {
      await createAgentLogServer({
        agent_role: "traffic-manager",
        event: "ad_campaign_created",
        metadata: {
          campaignId,
          platform: "meta",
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
      platform: "meta",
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
