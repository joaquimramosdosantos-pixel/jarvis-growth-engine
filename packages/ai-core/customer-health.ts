// packages/ai-core/customer-health.ts
// Usa o Customer Success Agent para avaliar a saúde de um cliente já convertido
// (pipeline_stage = "won") a partir do histórico de interações, e sugerir ações
// de retenção ou upsell.

import { runAgent } from "./run-agent";
import { CustomerSuccessAgent } from "../../agents/customer-success-agent";

export interface CustomerHealthInput {
  leadName?: string;
  daysSinceWon: number;
  interactionCount: number;
  daysSinceLastInteraction: number;
}

export interface CustomerHealthResult {
  success: boolean;
  healthStatus?: "healthy" | "at_risk" | "churning";
  recommendation?: string;
  error?: string;
}

/**
 * Avalia a "saúde" de um cliente convertido com base em sinais simples de
 * engajamento (tempo desde a última interação, volume de interações) e
 * devolve um status + recomendação de ação (onboarding, check-in, upsell).
 */
export async function assessCustomerHealth(
  input: CustomerHealthInput
): Promise<CustomerHealthResult> {
  const taskDescription = `Avalie a saúde deste cliente e retorne SOMENTE um JSON válido
(sem markdown, sem texto extra) no formato:
{"healthStatus": "<healthy|at_risk|churning>", "recommendation": "<ação recomendada em 1-2 frases>"}

Dados do cliente:
- Nome: ${input.leadName || "não informado"}
- Dias desde que virou cliente: ${input.daysSinceWon}
- Total de interações registradas: ${input.interactionCount}
- Dias desde a última interação: ${input.daysSinceLastInteraction}

Critérios: cliente recente (< 14 dias) sem nenhuma interação de onboarding = "at_risk".
Mais de 30 dias sem qualquer interação = "churning". Interações recentes e regulares = "healthy".`;

  const result = await runAgent({
    agent: CustomerSuccessAgent,
    taskDescription,
    maxTokens: 200,
  });

  if (!result.success || !result.output) {
    return { success: false, error: result.error || "Sem resposta do agente" };
  }

  try {
    const cleaned = result.output.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    return {
      success: true,
      healthStatus: parsed.healthStatus,
      recommendation: parsed.recommendation,
    };
  } catch {
    return {
      success: false,
      error: "Não foi possível interpretar a resposta do agente como JSON",
    };
  }
}
