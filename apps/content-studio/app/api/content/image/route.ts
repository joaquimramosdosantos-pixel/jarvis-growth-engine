// app/api/content/image/route.ts
import { NextRequest, NextResponse } from "next/server";
import { generateImage } from "@jarvis/ai-core";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt, provider } = body;

    if (!prompt) {
      return NextResponse.json({ error: "prompt é obrigatório" }, { status: 400 });
    }

    const result = await generateImage({ prompt, provider });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    return NextResponse.json({
      success: true,
      provider: result.provider,
      // Retorna já como data URI, pronto para usar em <img src="...">
      imageDataUri: `data:${result.mimeType};base64,${result.imageBase64}`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
