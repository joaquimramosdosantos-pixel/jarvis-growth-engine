// packages/ai-core/n8n-client.ts
// Dispara eventos para o n8n via webhook de saída, para que workflows no n8n
// possam reagir (notificar Slack, enviar email, atualizar planilha, etc.)
// sem precisar codar essa lógica dentro dos apps do Jarvis.

export type N8nEventType =
  | "hot_lead_qualified"
  | "proposal_sent"
  | "deal_won"
  | "customer_at_risk";

export interface N8nEventPayload {
  event: N8nEventType;
  timestamp: string;
  data: Record<string, unknown>;
}

export interface NotifyN8nResult {
  success: boolean;
  error?: string;
}

/**
 * Envia um evento para o webhook do n8n configurado em N8N_WEBHOOK_URL.
 * É best-effort por design: se o n8n estiver fora do ar ou a URL não estiver
 * configurada, isso NUNCA deve quebrar o fluxo principal (lead ainda é salvo,
 * proposta ainda é gerada, etc.) — só a notificação externa é perdida.
 */
export async function notifyN8n(
  event: N8nEventType,
  data: Record<string, unknown>
): Promise<NotifyN8nResult> {
  const webhookUrl = process.env.N8N_WEBHOOK_URL;

  if (!webhookUrl) {
    return { success: false, error: "N8N_WEBHOOK_URL não configurada" };
  }

  const payload: N8nEventPayload = {
    event,
    timestamp: new Date().toISOString(),
    data,
  };

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.N8N_API_KEY
          ? { Authorization: `Bearer ${process.env.N8N_API_KEY}` }
          : {}),
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      return { success: false, error: `n8n webhook error (${response.status}): ${errorBody}` };
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao chamar webhook do n8n",
    };
  }
}
