// app/api/content-calendar/[id]/publish/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { publishContent } from "@jarvis/ai-core";

export async function POST(
  req: NextRequest,
  { params: paramsPromise }: { params: Promise<{ id: string }> }
) {
  const params = await paramsPromise;
  try {
    const { data: item, error: fetchError } = await supabaseAdmin
      .from("content_calendar")
      .select("*")
      .eq("id", params.id)
      .single();

    if (fetchError || !item) {
      return NextResponse.json({ error: "Item não encontrado" }, { status: 404 });
    }

    const text = item.generated_content?.text;
    if (!text) {
      return NextResponse.json(
        { error: "Gere o texto do conteúdo antes de publicar" },
        { status: 400 }
      );
    }

    const result = await publishContent({
      channel: item.channel,
      text,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    const newStatus = result.requiresManualAction ? "scheduled" : "published";

    const { data: updated, error: updateError } = await supabaseAdmin
      .from("content_calendar")
      .update({ status: newStatus })
      .eq("id", params.id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      item: updated,
      requiresManualAction: result.requiresManualAction || false,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
