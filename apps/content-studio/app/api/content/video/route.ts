// app/api/content/video/route.ts
import { NextRequest, NextResponse } from "next/server";
import { generateVideo } from "@jarvis/ai-core";

// Geração de vídeo pode levar minutos — aumenta o tempo máximo de execução
// da função (em runtimes que respeitam isso, como Vercel com plano adequado).
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt, imageDataUri, aspectRatio } = body;

    if (!prompt) {
      return NextResponse.json({ error: "prompt é obrigatório" }, { status: 400 });
    }

    // Se veio uma imagem em data URI, extrai só a parte base64
    let imageBase64: string | undefined;
    if (imageDataUri && typeof imageDataUri === "string") {
      const match = imageDataUri.match(/^data:image\/\w+;base64,(.+)$/);
      imageBase64 = match ? match[1] : undefined;
    }

    const result = await generateVideo({ prompt, imageBase64, aspectRatio });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    return NextResponse.json({ success: true, videoUrl: result.videoUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
