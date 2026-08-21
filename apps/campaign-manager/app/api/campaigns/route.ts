// app/api/campaigns/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { generateCalendar } from "@jarvis/ai-core";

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

    // 1. Cria a campanha
    const { data: campaign, error: campaignError } = await supabaseAdmin
      .from("campaigns")
      .insert({
        organization_id: organizationId || null,
        name,
        objective: objective || null,
        channels,
        budget: budget || 0,
        status: "draft",
      })
      .select()
      .single();

    if (campaignError || !campaign) {
      return NextResponse.json(
        { error: campaignError?.message || "Erro ao criar campanha" },
        { status: 500 }
      );
    }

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

        const { error: insertError } = await supabaseAdmin
          .from("content_calendar")
          .insert(rows);

        if (!insertError) {
          calendarCreated = rows.length;
        } else {
          calendarError = insertError.message;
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

  let query = supabaseAdmin
    .from("campaigns")
    .select("*")
    .order("created_at", { ascending: false });

  if (organizationId) {
    query = query.eq("organization_id", organizationId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ campaigns: data });
}
