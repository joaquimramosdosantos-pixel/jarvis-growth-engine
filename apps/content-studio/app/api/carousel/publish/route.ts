// app/api/carousel/publish/route.ts
import { NextRequest, NextResponse } from "next/server";
import { publishCarouselToInstagram, publishCarouselToFacebook } from "@jarvis/ai-core";
import { uploadImageServer } from "@jarvis/platform-data-client";

interface SlideImage {
  slideNumber: number;
  imageDataUri: string; // data:image/png;base64,....
}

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

    // Etapa 1: sobe cada imagem gerada para o Storage (Platform Data Layer),
    // pegando a URL pública que a Meta Graph API exige
    const imageUrls: string[] = [];
    const uploadErrors: string[] = [];

    for (const slide of slideImages.sort((a, b) => a.slideNumber - b.slideNumber)) {
      const match = slide.imageDataUri.match(/^data:(image\/\w+);base64,(.+)$/);
      if (!match) {
        uploadErrors.push(`Slide ${slide.slideNumber}: formato de imagem inválido`);
        continue;
      }
      const [, mimeType, base64] = match;

      try {
        const { url } = await uploadImageServer(
          base64,
          mimeType,
          `carousel-slide-${slide.slideNumber}-${Date.now()}`
        );
        imageUrls.push(url);
      } catch (err) {
        uploadErrors.push(
          `Slide ${slide.slideNumber}: ${err instanceof Error ? err.message : "erro ao subir imagem"}`
        );
      }
    }

    if (imageUrls.length < 2) {
      return NextResponse.json(
        {
          error: "Não foi possível preparar imagens suficientes para o carrossel (mínimo 2)",
          uploadErrors,
        },
        { status: 502 }
      );
    }

    // Etapa 2: publica de verdade no canal escolhido
    const publishResult =
      channel === "instagram"
        ? await publishCarouselToInstagram({ imageUrls, caption })
        : await publishCarouselToFacebook({ imageUrls, caption });

    if (!publishResult.success) {
      return NextResponse.json(
        { error: publishResult.error, uploadErrors: uploadErrors.length ? uploadErrors : undefined },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      externalId: publishResult.externalId,
      imagesPublished: imageUrls.length,
      uploadErrors: uploadErrors.length ? uploadErrors : undefined,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro inesperado" },
      { status: 500 }
    );
  }
}
