// packages/ai-core/whatsapp-client.ts
// Cliente para enviar mensagens via WhatsApp Cloud API (Meta)

const WHATSAPP_API_VERSION = "v20.0";

export interface SendWhatsAppMessageInput {
  to: string; // número no formato internacional, ex: 5511999999999
  message: string;
}

export interface SendWhatsAppMessageResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Envia uma mensagem de texto via WhatsApp Cloud API.
 * Requer WHATSAPP_PHONE_NUMBER_ID e WHATSAPP_API_TOKEN nas variáveis de ambiente.
 */
export async function sendWhatsAppMessage(
  input: SendWhatsAppMessageInput
): Promise<SendWhatsAppMessageResult> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_API_TOKEN;

  if (!phoneNumberId || !token) {
    return {
      success: false,
      error: "WHATSAPP_PHONE_NUMBER_ID ou WHATSAPP_API_TOKEN não configurados",
    };
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: input.to,
          type: "text",
          text: { body: input.message },
        }),
      }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      return { success: false, error: `WhatsApp API error: ${errorBody}` };
    }

    const data = await response.json();
    return { success: true, messageId: data.messages?.[0]?.id };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro ao enviar mensagem WhatsApp",
    };
  }
}

/**
 * Extrai texto e telefone de uma mensagem recebida via webhook do WhatsApp Cloud API.
 * Retorna null se o payload não for uma mensagem de texto válida (ex: status de entrega).
 */
export function parseIncomingWhatsAppMessage(
  payload: any
): { from: string; text: string; profileName?: string } | null {
  try {
    const entry = payload.entry?.[0];
    const change = entry?.changes?.[0];
    const value = change?.value;
    const message = value?.messages?.[0];

    if (!message || message.type !== "text") return null;

    const contact = value?.contacts?.[0];

    return {
      from: message.from,
      text: message.text?.body || "",
      profileName: contact?.profile?.name,
    };
  } catch {
    return null;
  }
}
