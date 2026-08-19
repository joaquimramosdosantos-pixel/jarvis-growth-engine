// packages/ai-core/generate-content.ts
// Gera uma peça de conteúdo: Content Strategist define o ângulo, Copywriter escreve o texto final

import { runAgent } from "./run-agent";
import { ContentStrategistAgent } from "../../agents/content-strategist";
import { CopywriterAgent } from "../../agents/copywriter";

export type ContentChannel = "instagram" | "facebook" | "email" | "blog" | "whatsapp";
export type ContentFormat = "post" | "story" | "video" | "ad" | "email";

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
  error?: string;
}

/**
 * Gera uma peça de conteúdo em duas etapas:
 * 1. Content Strategist cria um brief estratégico curto (ângulo, gancho, objetivo)
 * 2. Copywriter transforma o brief em texto final pronto para publicar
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

  return {
    success: true,
    strategyBrief: strategyResult.output,
    finalText: copyResult.output,
  };
}
