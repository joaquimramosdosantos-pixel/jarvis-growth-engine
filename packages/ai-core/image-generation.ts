// packages/ai-core/image-generation.ts
// Gera imagens reais a partir de um briefing visual (texto), usando
// OpenAI (gpt-image-2) ou Google Gemini (Imagen), conforme disponibilidade
// das chaves de API e a preferência informada.

export type ImageProvider = "openai" | "gemini";

export interface GenerateImageInput {
  prompt: string;
  provider?: ImageProvider; // se omitido, tenta openai e cai para gemini
  size?: "1024x1024" | "1536x1024" | "1024x1536"; // usado pela OpenAI
  aspectRatio?: "1:1" | "16:9" | "9:16"; // usado pelo Gemini
}

export interface GenerateImageResult {
  success: boolean;
  provider?: ImageProvider;
  imageBase64?: string; // sem prefixo data:, só o base64 puro
  mimeType?: string;
  error?: string;
}

/**
 * Gera uma imagem a partir de um prompt de texto. Se `provider` não for
 * especificado, tenta OpenAI primeiro (se OPENAI_API_KEY existir) e cai
 * para Gemini (se GEMINI_API_KEY existir) em caso de falha ou ausência
 * da primeira chave.
 */
export async function generateImage(
  input: GenerateImageInput
): Promise<GenerateImageResult> {
  const provider = input.provider;

  if (provider === "openai" || (!provider && process.env.OPENAI_API_KEY)) {
    const result = await generateImageOpenAI(input);
    if (result.success || provider === "openai") return result;
    // sem provider explícito: cai para Gemini se OpenAI falhar
  }

  if (provider === "gemini" || !provider) {
    return generateImageGemini(input);
  }

  return { success: false, error: "Nenhum provedor de imagem configurado" };
}

async function generateImageOpenAI(
  input: GenerateImageInput
): Promise<GenerateImageResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { success: false, error: "OPENAI_API_KEY não configurada" };
  }

  try {
    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-image-2",
        prompt: input.prompt,
        size: input.size || "1024x1024",
        n: 1,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      return { success: false, provider: "openai", error: `OpenAI error: ${errorBody}` };
    }

    const data = await response.json();
    const b64 = data.data?.[0]?.b64_json;

    if (!b64) {
      return { success: false, provider: "openai", error: "Resposta sem imagem" };
    }

    return { success: true, provider: "openai", imageBase64: b64, mimeType: "image/png" };
  } catch (err) {
    return {
      success: false,
      provider: "openai",
      error: err instanceof Error ? err.message : "Erro ao gerar imagem (OpenAI)",
    };
  }
}

async function generateImageGemini(
  input: GenerateImageInput
): Promise<GenerateImageResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { success: false, error: "GEMINI_API_KEY não configurada" };
  }

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          instances: [{ prompt: input.prompt }],
          parameters: {
            sampleCount: 1,
            aspectRatio: input.aspectRatio || "1:1",
          },
        }),
      }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      return { success: false, provider: "gemini", error: `Gemini error: ${errorBody}` };
    }

    const data = await response.json();
    const b64 = data.predictions?.[0]?.bytesBase64Encoded;

    if (!b64) {
      return { success: false, provider: "gemini", error: "Resposta sem imagem" };
    }

    return { success: true, provider: "gemini", imageBase64: b64, mimeType: "image/png" };
  } catch (err) {
    return {
      success: false,
      provider: "gemini",
      error: err instanceof Error ? err.message : "Erro ao gerar imagem (Gemini)",
    };
  }
}
