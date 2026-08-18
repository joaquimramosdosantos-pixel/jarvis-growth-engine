// packages/ai-core/qualify-lead.ts
// Usa o Lead Qualifier Agent para calcular score e tier de um lead

import { runAgent } from "./run-agent";
import { LeadQualifierAgent } from "../../agents/lead-qualifier";

export interface LeadQualificationInput {
  name?: string;
  email?: string;
  company?: string;
  role?: string;
  message?: string;
  source: string;
}

export interface LeadQualificationResult {
  success: boolean;
  score?: number;
  tier?: "cold" | "warm" | "hot";
  reasoning?: string;
  error?: string;
}

/**
 * Roda o Lead Qualifier Agent sobre os dados de um lead recém-capturado
 * e retorna um score de 0-100 + tier + justificativa.
 *
 * Espera que o agente responda em JSON estruturado (instruído na task).
 */
export async function qualifyLead(
  lead: LeadQualificationInput
): Promise<LeadQualificationResult> {
  const taskDescription = `Analise o lead abaixo e retorne SOMENTE um JSON válido (sem markdown, sem texto extra) no formato:
{"score": <número de 0 a 100>, "tier": "<cold|warm|hot>", "reasoning": "<justificativa curta em português>"}

Dados do lead:
- Nome: ${lead.name || "não informado"}
- Email: ${lead.email || "não informado"}
- Empresa: ${lead.company || "não informado"}
- Cargo: ${lead.role || "não informado"}
- Mensagem/Interesse: ${lead.message || "não informado"}
- Origem: ${lead.source}

Critérios: fit de empresa, relevância do cargo, clareza de intenção na mensagem, urgência percebida.`;

  const result = await runAgent({
    agent: LeadQualifierAgent,
    taskDescription,
    maxTokens: 300,
  });

  if (!result.success || !result.output) {
    return { success: false, error: result.error || "Sem resposta do agente" };
  }

  try {
    const cleaned = result.output.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    return {
      success: true,
      score: parsed.score,
      tier: parsed.tier,
      reasoning: parsed.reasoning,
    };
  } catch {
    return {
      success: false,
      error: "Não foi possível interpretar a resposta do agente como JSON",
    };
  }
}
