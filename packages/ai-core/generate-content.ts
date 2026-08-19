// packages/ai-core/generate-content.ts
// Gera uma peça de conteúdo: Content Strategist define o ângulo, Copywriter escreve o texto final,
// e para formatos visuais (story/video/ad) o Creative Agent gera um briefing de imagem/vídeo junto.

import { runAgent } from "./run-agent";
import { ContentStrategistAgent } from "../../agents/content-strategist";
import { CopywriterAgent } from "../../agents/copywriter";
import { CreativeAgent } from "../../agents/creative-agent";

export type ContentChannel = "instagram" | "facebook" | "email" | "blog" | "whatsapp";
export type ContentFormat = "post" | "story" | "video" | "ad" | "email";

const VISUAL_FORMATS: ContentFormat[] = ["story", "video", "ad"];

export interface GenerateContentInput {
  channel: ContentChannel;
  format: ContentFormat;
  topic: string;
  productContext?: string;
  targetAudience?: string;
}

export interface GeneratedContent {
  success: boolean;
  strategyBrief?: string;
  finalText?: string;
  visualBrief?: string;
  error?: string;
}

/**
 * Gera uma peça de conteúdo em até 3 etapas:
 * 1. Content Strategist cria um brief estratégico curto (ângulo, gancho, objetivo)
 * 2. Copywriter transforma o brief em texto final pronto para publicar
 * 3. (Somente para story/video/ad) Creative Agent gera um briefing visual complementar
 */
export async function generateContent(
  input: GenerateContentInput
): Promise<GeneratedContent> {
  // Etapa 1 — Estratégia
  const strategyTask = `Defina o ângulo estratégico para uma peça de conteúdo tipo "${input.format}"
no canal "${input.channel}" sobre o tema: "${input.topic}".

${input.productContext ? `Contexto do produto: ${input.productContext}` : ""}
${input.targetAudience ? `Público-alvo: ${input.targetAudience}` : ""}

Responda em no máximo 3 frases: qual o gancho/ângulo, qual a emoção a explorar, e qual o objetivo (educar, converter, engajar).`;

  const strategyResult = await runAgent({
    agent: ContentStrategistAgent,
    taskDescription: strategyTask,
    maxTokens: 200,
  });

  if (!strategyResult.success || !strategyResult.output) {
    return { success: false, error: strategyResult.error || "Falha na etapa de estratégia" };
  }

  // Etapa 2 — Copywriting
  const copyTask = `Com base neste briefing estratégico:

"${strategyResult.output}"

Escreva o texto final para um "${input.format}" no canal "${input.channel}" sobre "${input.topic}".
${input.channel === "instagram" || input.channel === "facebook" ? "Inclua 3-5 hashtags relevantes ao final." : ""}
${input.format === "email" ? "Inclua uma linha de assunto (subject) antes do corpo do email." : ""}
Seja direto, natural e sem clichês de marketing genéricos.`;

  const copyResult = await runAgent({
    agent: CopywriterAgent,
    taskDescription: copyTask,
    maxTokens: 500,
  });

  if (!copyResult.success || !copyResult.output) {
    return {
      success: false,
      strategyBrief: strategyResult.output,
      error: copyResult.error || "Falha na etapa de copywriting",
    };
  }

  // Etapa 3 — Briefing visual (apenas formatos que precisam de imagem/vídeo)
  let visualBrief: string | undefined;
  if (VISUAL_FORMATS.includes(input.format)) {
    const visualTask = `Com base neste briefing estratégico e no texto final abaixo, escreva um briefing visual
curto (máximo 80 palavras) para quem for gerar a imagem ou vídeo de um "${input.format}":

Briefing estratégico: "${strategyResult.output}"
Texto final: "${copyResult.output}"

Descreva: composição/cenário, paleta de cores sugerida, elemento central, e o tom visual (ex: minimalista,
vibrante, corporativo). Não descreva o texto novamente, foque só no visual.`;

    const visualResult = await runAgent({
      agent: CreativeAgent,
      taskDescription: visualTask,
      maxTokens: 200,
    });

    // Best-effort: se falhar, o conteúdo textual ainda é retornado normalmente
    if (visualResult.success && visualResult.output) {
      visualBrief = visualResult.output;
    }
  }

  return {
    success: true,
    strategyBrief: strategyResult.output,
    finalText: copyResult.output,
    visualBrief,
  };
}

