// packages/ai-core/prospect-lead.ts
// Usa o Lead Prospector Agent para validar/enriquecer os dados de um lead
// ANTES da qualificação (Lead Qualifier), como no fluxo descrito na documentação
// de vendas: Captação → Prospecção (validação) → Qualificação.

import { runAgent } from "./run-agent";
import { LeadProspectorAgent } from "../../agents/lead-prospector";

export interface ProspectLeadInput {
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  message?: string;
  source: string;
}

export interface ProspectLeadResult {
  success: boolean;
  isValid?: boolean;
  cleanedName?: string;
  inferredCompany?: string | null;
  notes?: string;
  error?: string;
}

/**
 * Roda o Lead Prospector Agent sobre os dados brutos de um lead para:
 * - sinalizar se os dados parecem válidos (email/nome plausíveis, não é spam óbvio)
 * - normalizar o nome (capitalização, remover ruído)
 * - tentar inferir a empresa a partir do domínio do email, se não informada
 *
 * É uma etapa best-effort e barata (poucos tokens) que roda antes da qualificação.
 */
export async function prospectLead(
  input: ProspectLeadInput
): Promise<ProspectLeadResult> {
  const taskDescription = `Valide e normalize os dados brutos de um lead recém-capturado. Retorne SOMENTE
um JSON válido (sem markdown, sem texto extra) no formato:
{"isValid": <true|false>, "cleanedName": "<nome normalizado ou null>", "inferredCompany": "<empresa inferida pelo domínio do email, ou null>", "notes": "<observação curta em português>"}

Dados brutos:
- Nome: ${input.name || "não informado"}
- Email: ${input.email || "não informado"}
- Telefone: ${input.phone || "não informado"}
- Empresa informada: ${input.company || "não informado"}
- Mensagem: ${input.message || "não informado"}
- Origem: ${input.source}

isValid deve ser false apenas se os dados parecerem claramente falsos, spam, ou incompletos demais
(ex: sem email nem telefone). Domínios de email pessoais (gmail, hotmail, outlook, yahoo) NÃO devem
gerar inferredCompany — só infira empresa de domínios corporativos.`;

  const result = await runAgent({
    agent: LeadProspectorAgent,
    taskDescription,
    maxTokens: 250,
  });

  if (!result.success || !result.output) {
    return { success: false, error: result.error || "Sem resposta do agente" };
  }

  try {
    const cleaned = result.output.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    return {
      success: true,
      isValid: parsed.isValid,
      cleanedName: parsed.cleanedName,
      inferredCompany: parsed.inferredCompany,
      notes: parsed.notes,
    };
  } catch {
    return {
      success: false,
      error: "Não foi possível interpretar a resposta do agente como JSON",
    };
  }
}
