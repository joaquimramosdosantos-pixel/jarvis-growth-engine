// app/api/content-calendar/[id]/generate/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { generateContent } from "@jarvis/ai-core";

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

    const result = await generateContent({
      channel: item.channel,
      format: item.content_type,
      topic: item.content_brief || "conteúdo de marketing",
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    const { data: updated, error: updateError } = await supabaseAdmin
      .from("content_calendar")
      .update({
        generated_content: { text: result.finalText, visualBrief: result.visualBrief },
        status: "in_progress",
      })
      .eq("id", params.id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, item: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
