// packages/ai-core/run-agent.ts
// Motor governado: sem contexto completo, nenhuma chamada externa acontece.

import { callAnthropic, AnthropicMessage } from "./client";
import {
  decideGovernedAction,
  externalActionsEnabled,
  recordGovernedCost,
  type Decision,
  type GovernanceContext,
} from "./governance";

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
  governance?: GovernanceContext;
  /** Saída sintética para demonstração/testes; nunca chama provedor. */
  simulatedOutput?: string;
}

export interface RunAgentOutput {
  success: boolean;
  agentRole: string;
  output?: string;
  error?: string;
  executionTimeMs: number;
  tokensUsed?: number;
  decision: Decision;
  costCents: number;
  externalCallMade: boolean;
}

export async function runAgent(input: RunAgentInput): Promise<RunAgentOutput> {
  const startTime = Date.now();
  const blocked = (decision: Decision, error: string): RunAgentOutput => ({
    success: false,
    agentRole: input.agent.role,
    error,
    executionTimeMs: Date.now() - startTime,
    decision,
    costCents: 0,
    externalCallMade: false,
  });

  if (!input.governance) {
    return blocked("deny", "Governança obrigatória ausente: organização, política, permissão, limite, risco e idempotência.");
  }
  if (input.governance.agentId !== input.agent.role) {
    return blocked("deny", "Agente da governança não corresponde ao agente solicitado.");
  }

  const decision = decideGovernedAction(input.governance);
  if (decision !== "allow") {
    return blocked(
      decision,
      decision === "needs_human_approval"
        ? "Aguardando aprovação humana diferente do solicitante."
        : "Ação bloqueada pela governança.",
    );
  }

  if (input.simulatedOutput !== undefined) {
    recordGovernedCost(input.governance);
    return {
      success: true,
      agentRole: input.agent.role,
      output: input.simulatedOutput,
      executionTimeMs: Date.now() - startTime,
      tokensUsed: 0,
      decision,
      costCents: input.governance.estimatedCostCents,
      externalCallMade: false,
    };
  }

  if (!externalActionsEnabled()) {
    return blocked("deny", "Ações externas desativadas. Use saída simulada ou habilite somente após staging e aprovação.");
  }

  const contextBlock = input.context
    ? `\n\nContexto adicional:\n${JSON.stringify(input.context, null, 2)}`
    : "";
  const messages: AnthropicMessage[] = [
    { role: "user", content: `${input.taskDescription}${contextBlock}` },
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
      decision,
      costCents: 0,
      externalCallMade: true,
    };
  }

  recordGovernedCost(input.governance);
  return {
    success: true,
    agentRole: input.agent.role,
    output: result.text,
    executionTimeMs,
    tokensUsed: (result.usage?.inputTokens || 0) + (result.usage?.outputTokens || 0),
    decision,
    costCents: input.governance.estimatedCostCents,
    externalCallMade: true,
  };
}
