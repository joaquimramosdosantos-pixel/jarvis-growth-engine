// app/api/campaigns/route.ts
import { NextRequest, NextResponse } from "next/server";
import { generateCalendar } from "@jarvis/ai-core";
import {
  createCampaignServer,
  createContentCalendarItemsServer,
  getCampaignsServer,
} from "@jarvis/platform-data-client";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { organizationId, name, objective, channels, budget, generateInitialCalendar } = body;

    if (!name || !channels?.length) {
      return NextResponse.json(
        { error: "name e channels são obrigatórios" },
        { status: 400 }
      );
    }

    // 1. Cria a campanha (via Data API, não mais Supabase direto)
    const { campaign } = await createCampaignServer({
      organizationId: organizationId || null,
      name,
      objective: objective || null,
      channels,
      budget: budget || 0,
      status: "draft",
    });

    // 2. Gera calendário inicial de conteúdo (best-effort, opcional)
    let calendarCreated = 0;
    let calendarError: string | null = null;

    if (generateInitialCalendar) {
      const calendarResult = await generateCalendar({
        campaignName: name,
        objective: objective || "atrair e converter leads",
        channels,
        daysAhead: 7,
      });

      if (calendarResult.success && calendarResult.suggestions) {
        const rows = calendarResult.suggestions.map((s) => {
          const date = new Date();
          date.setDate(date.getDate() + s.dayOffset);
          return {
            campaign_id: campaign.id,
            scheduled_date: date.toISOString(),
            channel: s.channel,
            content_type: s.contentType,
            content_brief: s.topic,
            status: "planned" as const,
          };
        });

        try {
          const { items } = await createContentCalendarItemsServer(rows);
          calendarCreated = items?.length || 0;
        } catch (err) {
          calendarError = err instanceof Error ? err.message : "Erro ao criar calendário";
        }
      } else {
        calendarError = calendarResult.error || null;
      }
    }

    return NextResponse.json({
      success: true,
      campaign,
      calendarCreated,
      calendarError,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const organizationId = searchParams.get("organizationId");

  try {
    const { campaigns } = await getCampaignsServer(organizationId);
    return NextResponse.json({ campaigns });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
