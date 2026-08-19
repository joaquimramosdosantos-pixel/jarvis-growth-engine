// packages/ai-core/generate-calendar.ts
// Marketing Director planeja um calendário inicial de conteúdo para uma campanha nova

import { runAgent } from "./run-agent";
import { MarketingDirectorAgent } from "../../agents/marketing-director";

export interface GenerateCalendarInput {
  campaignName: string;
  objective: string;
  channels: string[];
  daysAhead: number; // ex: 7 (uma semana)
}

export interface CalendarSuggestion {
  dayOffset: number; // 0 = hoje, 1 = amanhã, etc.
  channel: string;
  contentType: "post" | "story" | "video" | "ad" | "email";
  topic: string;
}

export interface GenerateCalendarResult {
  success: boolean;
  suggestions?: CalendarSuggestion[];
  error?: string;
}

/**
 * Pede ao Marketing Director para sugerir um calendário de conteúdo inicial
 * (data relativa, canal, tipo de conteúdo e tema) para os próximos N dias.
 */
export async function generateCalendar(
  input: GenerateCalendarInput
): Promise<GenerateCalendarResult> {
  const taskDescription = `Planeje um calendário de conteúdo para a campanha "${input.campaignName}"
com objetivo: "${input.objective}".

Canais disponíveis: ${input.channels.join(", ")}
Período: próximos ${input.daysAhead} dias

Retorne SOMENTE um JSON válido (sem markdown, sem texto extra), um array de sugestões no formato:
[{"dayOffset": 0, "channel": "instagram", "contentType": "post", "topic": "..."}]

Regras: distribua as publicações de forma realista (nem todo dia em todos os canais), varie o contentType
entre "post", "story", "video", "ad" e "email" conforme o canal, e crie temas específicos e variados
(não genéricos como "engajamento" — descreva o ângulo real do conteúdo).`;

  const result = await runAgent({
    agent: MarketingDirectorAgent,
    taskDescription,
    maxTokens: 800,
  });

  if (!result.success || !result.output) {
    return { success: false, error: result.error || "Sem resposta do agente" };
  }

  try {
    const cleaned = result.output.replace(/```json|```/g, "").trim();
    const suggestions = JSON.parse(cleaned);
    return { success: true, suggestions };
  } catch {
    return {
      success: false,
      error: "Não foi possível interpretar a resposta do agente como JSON",
    };
  }
}
