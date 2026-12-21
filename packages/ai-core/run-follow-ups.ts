// packages/ai-core/run-follow-ups.ts
// Verifica leads parados no funil e dispara follow-up automático (email ou WhatsApp)

import { runAgent } from "./run-agent";
import { FollowUpAgent } from "../../agents/follow-up-agent";
import { sendWhatsAppMessage } from "./whatsapp-client";
import type { GovernanceContext, WhatsAppGate } from "./governance";

export interface LeadForFollowUp {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  pipeline_stage: string;
  score_tier: "cold" | "warm" | "hot";
  daysSinceLastInteraction: number;
}

export interface FollowUpRule {
  minDaysInactive: number;
  maxDaysInactive: number;
  stages: string[];
}

// Regras simples de follow-up por tempo de inatividade (D+1, D+3, D+7)
export const FOLLOW_UP_RULES: FollowUpRule[] = [
  { minDaysInactive: 1, maxDaysInactive: 2, stages: ["new", "qualifying"] },
  { minDaysInactive: 3, maxDaysInactive: 4, stages: ["qualified", "demo", "proposal"] },
  { minDaysInactive: 7, maxDaysInactive: 8, stages: ["proposal", "negotiation"] },
];

export interface FollowUpResult {
  leadId: string;
  success: boolean;
  channel: "whatsapp" | "email" | "none";
  message?: string;
  error?: string;
}

/**
 * Verifica se um lead se encaixa em alguma regra de follow-up e, se sim,
 * gera a mensagem com o Follow-up Agent e envia (hoje: WhatsApp; email fica
 * registrado para envio externo, já que não há provedor de email configurado).
 */
export async function runFollowUpForLead(
  lead: LeadForFollowUp,
  options?: {
    governance?: GovernanceContext;
    whatsappGate?: WhatsAppGate;
    simulatedMessage?: string;
  }
): Promise<FollowUpResult> {
  const matchingRule = FOLLOW_UP_RULES.find(
    (rule) =>
      lead.daysSinceLastInteraction >= rule.minDaysInactive &&
      lead.daysSinceLastInteraction <= rule.maxDaysInactive &&
      rule.stages.includes(lead.pipeline_stage)
  );

  if (!matchingRule) {
    return { leadId: lead.id, success: true, channel: "none" };
  }

  const taskDescription = `Escreva uma mensagem curta de follow-up (máximo 60 palavras) para um lead que está
${lead.daysSinceLastInteraction} dias sem interação, atualmente no estágio "${lead.pipeline_stage}" do funil.

Nome do lead: ${lead.name || "não informado"}
Tier: ${lead.score_tier}

A mensagem deve reengajar sem soar insistente, e terminar com uma pergunta simples que facilite a resposta.
Não use saudação genérica tipo "Olá, tudo bem?" — vá direto ao ponto de forma humana.`;

  const agentResult = await runAgent({
    agent: FollowUpAgent,
    taskDescription,
    maxTokens: 200,
    governance: options?.governance,
    simulatedOutput: options?.simulatedMessage,
  });

  if (!agentResult.success || !agentResult.output) {
    return {
      leadId: lead.id,
      success: false,
      channel: "none",
      error: agentResult.error || "Falha ao gerar mensagem de follow-up",
    };
  }

  // Prioriza WhatsApp se houver telefone; senão, deixa registrado para envio por email
  if (lead.phone) {
    const sendResult = await sendWhatsAppMessage({
      to: lead.phone,
      message: agentResult.output,
      gate: options?.whatsappGate,
    });

    return {
      leadId: lead.id,
      success: sendResult.success,
      channel: "whatsapp",
      message: agentResult.output,
      error: sendResult.error,
    };
  }

  // Sem telefone: mensagem gerada mas precisa ser enviada por email manualmente
  // (ou por integração de email provider, não implementada neste MVP)
  return {
    leadId: lead.id,
    success: true,
    channel: "email",
    message: agentResult.output,
  };
}
