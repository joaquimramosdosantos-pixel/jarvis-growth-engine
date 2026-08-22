// app/api/carousel/route.ts
import { NextRequest, NextResponse } from "next/server";
import { generateCarousel } from "@jarvis/ai-core";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { channel, topic, numSlides, productContext, targetAudience } = body;

    if (!channel || !topic) {
      return NextResponse.json({ error: "channel e topic são obrigatórios" }, { status: 400 });
    }

    const result = await generateCarousel({
      channel,
      topic,
      numSlides,
      productContext,
      targetAudience,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
