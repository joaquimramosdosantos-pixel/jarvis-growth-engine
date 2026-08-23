// lib/executeCarouselPublish.ts
//
// Execução REAL da publicação (upload das imagens + Meta Graph API).
// Não decide se pode rodar — isso é responsabilidade do Governance
// Engine (jarvis-core). Este arquivo só executa depois que a decisão
// já foi tomada (ALLOW direto, ou aprovação manual de um item da fila).

import { publishCarouselToInstagram, publishCarouselToFacebook } from "@jarvis/ai-core";
import { uploadImageServer } from "@jarvis/platform-data-client";

export interface SlideImage {
  slideNumber: number;
  imageDataUri: string; // data:image/png;base64,....
}

export interface ExecutePublishResult {
  success: boolean;
  externalId?: string;
  imagesPublished?: number;
  uploadErrors?: string[];
  error?: string;
}

export async function executeCarouselPublish(
  channel: "instagram" | "facebook",
  caption: string,
  slideImages: SlideImage[]
): Promise<ExecutePublishResult> {
  const imageUrls: string[] = [];
  const uploadErrors: string[] = [];

  for (const slide of [...slideImages].sort((a, b) => a.slideNumber - b.slideNumber)) {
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
    return {
      success: false,
      error: "Não foi possível preparar imagens suficientes para o carrossel (mínimo 2)",
      uploadErrors,
    };
  }

  const publishResult =
    channel === "instagram"
      ? await publishCarouselToInstagram({ imageUrls, caption })
      : await publishCarouselToFacebook({ imageUrls, caption });

  if (!publishResult.success) {
    return {
      success: false,
      error: publishResult.error,
      uploadErrors: uploadErrors.length ? uploadErrors : undefined,
    };
  }

  return {
    success: true,
    externalId: publishResult.externalId,
    imagesPublished: imageUrls.length,
    uploadErrors: uploadErrors.length ? uploadErrors : undefined,
  };
}
