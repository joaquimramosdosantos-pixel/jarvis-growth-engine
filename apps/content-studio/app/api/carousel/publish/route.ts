// app/api/carousel/publish/route.ts
//
// Execução DIRETA — sem consultar o Governance Engine. Usada em 2
// situações: (1) internamente por /api/carousel/request-publish quando
// a decisão já foi ALLOW; (2) pela tela de Aprovações, quando um item
// da fila é aprovado manualmente (a decisão humana já aconteceu).
//
// Nunca chamar esta rota diretamente do formulário de geração — o
// caminho correto para isso é /api/carousel/request-publish, que
// consulta a política antes de executar.

import { NextRequest, NextResponse } from "next/server";
import { executeCarouselPublish, SlideImage } from "@/lib/executeCarouselPublish";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { channel, caption, slideImages } = body as {
      channel: "instagram" | "facebook";
      caption: string;
      slideImages: SlideImage[];
    };

    if (!channel || !caption || !slideImages?.length) {
      return NextResponse.json(
        { error: "channel, caption e slideImages são obrigatórios" },
        { status: 400 }
      );
    }
    if (channel !== "instagram" && channel !== "facebook") {
      return NextResponse.json(
        { error: "Publicação automática só está disponível para Instagram e Facebook" },
        { status: 400 }
      );
    }

    const result = await executeCarouselPublish(channel, caption, slideImages);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error, uploadErrors: result.uploadErrors },
        { status: 502 }
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
