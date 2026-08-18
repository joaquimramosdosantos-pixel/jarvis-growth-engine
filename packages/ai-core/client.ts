// packages/ai-core/client.ts
// Cliente compartilhado para chamadas à API da Anthropic

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const DEFAULT_MODEL = "claude-sonnet-4-6";

export interface AnthropicMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AnthropicCallOptions {
  systemPrompt: string;
  messages: AnthropicMessage[];
  maxTokens?: number;
  model?: string;
}

export interface AnthropicCallResult {
  success: boolean;
  text?: string;
  error?: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

/**
 * Chama a API da Anthropic com um system prompt de agente + histórico de mensagens.
 * Requer ANTHROPIC_API_KEY nas variáveis de ambiente.
 */
export async function callAnthropic(
  options: AnthropicCallOptions
): Promise<AnthropicCallResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return {
      success: false,
      error: "ANTHROPIC_API_KEY não configurada no ambiente",
    };
  }

  try {
    const response = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: options.model || DEFAULT_MODEL,
        max_tokens: options.maxTokens || 1500,
        system: options.systemPrompt,
        messages: options.messages,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      return {
        success: false,
        error: `Anthropic API error (${response.status}): ${errorBody}`,
      };
    }

    const data = await response.json();
    const textBlock = data.content?.find((c: any) => c.type === "text");

    return {
      success: true,
      text: textBlock?.text || "",
      usage: {
        inputTokens: data.usage?.input_tokens || 0,
        outputTokens: data.usage?.output_tokens || 0,
      },
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro desconhecido na chamada à IA",
    };
  }
}
