// packages/ai-core/video-generation.ts
// Gera vídeos curtos (8s, com áudio nativo) a partir de um prompt de texto,
// usando o modelo Veo 3.1 via Gemini API. A OpenAI não oferece uma API
// pública de geração de vídeo neste momento (ago/2026) — por isso este
// módulo usa exclusivamente o Gemini.
//
// Geração de vídeo é assíncrona (long-running operation): a chamada inicial
// retorna um "operation name", que precisa ser consultado periodicamente
// até o vídeo ficar pronto. Esta função já faz esse polling internamente,
// então o chamador só recebe o resultado final (ou o erro).

export interface GenerateVideoInput {
  prompt: string;
  imageBase64?: string; // opcional: anima uma imagem existente (image-to-video)
  aspectRatio?: "16:9" | "9:16";
  maxWaitMs?: number; // tempo máximo de espera pelo vídeo (padrão: 3 min)
}

export interface GenerateVideoResult {
  success: boolean;
  videoUrl?: string; // URL temporária dos servidores do Google (expira em ~2 dias)
  error?: string;
}

const VEO_MODEL = "veo-3.1-generate-preview";
const POLL_INTERVAL_MS = 10_000;
const DEFAULT_MAX_WAIT_MS = 3 * 60 * 1000; // 3 minutos

/**
 * Gera um vídeo curto via Veo 3.1. Best-effort e com timeout — geração de
 * vídeo pode levar de 1 a vários minutos, então use um timeout generoso ao
 * chamar isso de uma rota de API (ou considere rodar em background/fila
 * em produção real, em vez de bloquear a requisição).
 */
export async function generateVideo(
  input: GenerateVideoInput
): Promise<GenerateVideoResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { success: false, error: "GEMINI_API_KEY não configurada" };
  }

  try {
    // 1. Inicia a operação de geração
    const instance: Record<string, unknown> = { prompt: input.prompt };
    if (input.imageBase64) {
      instance.image = { bytesBase64Encoded: input.imageBase64, mimeType: "image/png" };
    }

    const startResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${VEO_MODEL}:predictLongRunning`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          instances: [instance],
          parameters: {
            aspectRatio: input.aspectRatio || "16:9",
          },
        }),
      }
    );

    if (!startResponse.ok) {
      const errorBody = await startResponse.text();
      return { success: false, error: `Veo API error (start): ${errorBody}` };
    }

    const startData = await startResponse.json();
    const operationName = startData.name;

    if (!operationName) {
      return { success: false, error: "Resposta sem nome de operação" };
    }

    // 2. Faz polling até o vídeo ficar pronto ou estourar o timeout
    const maxWait = input.maxWaitMs || DEFAULT_MAX_WAIT_MS;
    const startTime = Date.now();

    while (Date.now() - startTime < maxWait) {
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));

      const statusResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/${operationName}`,
        { headers: { "x-goog-api-key": apiKey } }
      );

      if (!statusResponse.ok) {
        continue; // tenta de novo no próximo ciclo
      }

      const statusData = await statusResponse.json();

      if (statusData.done) {
        const videoUri =
          statusData.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri;

        if (videoUri) {
          return { success: true, videoUrl: videoUri };
        }

        return {
          success: false,
          error: statusData.error?.message || "Operação concluída sem vídeo retornado",
        };
      }
    }

    return {
      success: false,
      error: `Timeout: vídeo não ficou pronto em ${maxWait / 1000}s. A operação (${operationName}) pode ainda estar processando — tente consultar novamente mais tarde.`,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao gerar vídeo (Gemini Veo)",
    };
  }
}
