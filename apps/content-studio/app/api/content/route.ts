// app/api/content/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { generateContent } from "@jarvis/ai-core";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { campaignId, channel, format, topic, productContext, targetAudience, scheduledDate } = body;

    if (!channel || !format || !topic) {
      return NextResponse.json(
        { error: "channel, format e topic são obrigatórios" },
        { status: 400 }
      );
    }

    // 1. Gera o conteúdo (Content Strategist + Copywriter)
    const result = await generateContent({
      channel,
      format,
      topic,
      productContext,
      targetAudience,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    // 2. Salva no calendário de conteúdo (se houver campanha associada)
    let saved = null;
    if (campaignId) {
      const { data, error } = await supabaseAdmin
        .from("content_calendar")
        .insert({
          campaign_id: campaignId,
          scheduled_date: scheduledDate || new Date().toISOString(),
          channel,
          content_type: format,
          content_brief: result.strategyBrief,
          generated_content: { text: result.finalText },
          status: "planned",
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      saved = data;
    }

    return NextResponse.json({
      success: true,
      strategyBrief: result.strategyBrief,
      finalText: result.finalText,
      visualBrief: result.visualBrief,
      saved,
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
  const campaignId = searchParams.get("campaignId");

  let query = supabaseAdmin
    .from("content_calendar")
    .select("*")
    .order("scheduled_date", { ascending: false });

  if (campaignId) {
    query = query.eq("campaign_id", campaignId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ items: data });
}
