// packages/ai-core/run-agent.ts
// Motor de execução: pega um Agent (definido em /agents) e roda uma task real

import { callAnthropic, AnthropicMessage } from "./client";

export interface AgentDefinition {
  role: string;
  name: string;
  systemPrompt: string;
}

export interface RunAgentInput {
  agent: AgentDefinition;
  taskDescription: string;
  context?: Record<string, unknown>;
  maxTokens?: number;
}

export interface RunAgentOutput {
  success: boolean;
  agentRole: string;
  output?: string;
  error?: string;
  executionTimeMs: number;
  tokensUsed?: number;
}

/**
 * Executa uma task com um agente específico, chamando a Anthropic API
 * com o systemPrompt do agente + a descrição da task (+ contexto opcional).
 */
export async function runAgent(input: RunAgentInput): Promise<RunAgentOutput> {
  const startTime = Date.now();

  const contextBlock = input.context
    ? `\n\nContexto adicional:\n${JSON.stringify(input.context, null, 2)}`
    : "";

  const messages: AnthropicMessage[] = [
    {
      role: "user",
      content: `${input.taskDescription}${contextBlock}`,
    },
  ];

  const result = await callAnthropic({
    systemPrompt: input.agent.systemPrompt,
    messages,
    maxTokens: input.maxTokens,
  });

  const executionTimeMs = Date.now() - startTime;

  if (!result.success) {
    return {
      success: false,
      agentRole: input.agent.role,
      error: result.error,
      executionTimeMs,
    };
  }

  return {
    success: true,
    agentRole: input.agent.role,
    output: result.text,
    executionTimeMs,
    tokensUsed: (result.usage?.inputTokens || 0) + (result.usage?.outputTokens || 0),
  };
}
