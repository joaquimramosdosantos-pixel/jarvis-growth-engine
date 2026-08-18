// packages/ai-core/generate-proposal.ts
// Usa o Sales Agent para redigir uma proposta personalizada para um lead qualificado

import { runAgent } from "./run-agent";
import { SalesAgent } from "../../agents/sales-agent";

export interface ProposalPlanInput {
  leadName?: string;
  leadCompany?: string;
  leadNeed?: string;
  planName: string;
  price: number;
  billingPeriod: "mensal" | "anual";
}

export interface GeneratedProposal {
  success: boolean;
  proposalText?: string;
  error?: string;
}

/**
 * Gera o texto de uma proposta comercial personalizada usando o Sales Agent.
 * O texto é destinado a ser enviado por email/WhatsApp junto do link de pagamento.
 */
export async function generateProposal(
  input: ProposalPlanInput
): Promise<GeneratedProposal> {
  const taskDescription = `Escreva uma proposta comercial curta e persuasiva (máximo 150 palavras) para o seguinte lead:

- Nome: ${input.leadName || "Cliente"}
- Empresa: ${input.leadCompany || "não informado"}
- Necessidade identificada: ${input.leadNeed || "não informado"}

Plano oferecido: ${input.planName}
Preço: R$ ${input.price.toFixed(2)} (cobrança ${input.billingPeriod})

A proposta deve: reforçar o valor da solução para a necessidade do lead, apresentar o preço com naturalidade,
e terminar com uma chamada clara para ação (ex: "clique no link abaixo para confirmar").
Não inclua saudação genérica tipo "Prezado(a)" — seja direto e humano. Não inclua o link de pagamento no texto
(ele será anexado separadamente).`;

  const result = await runAgent({
    agent: SalesAgent,
    taskDescription,
    maxTokens: 400,
  });

  if (!result.success || !result.output) {
    return { success: false, error: result.error || "Sem resposta do agente" };
  }

  return { success: true, proposalText: result.output };
}
