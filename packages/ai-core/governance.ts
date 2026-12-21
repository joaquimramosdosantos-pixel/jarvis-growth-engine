// Governança obrigatória do Growth Engine.
// Nenhuma ação externa é executada por padrão: sem organização, política,
// permissão, consentimento quando aplicável, teto, idempotência e aprovação
// humana para risco alto/financeiro, a decisão é bloquear.

export type Risk = "low" | "medium" | "high" | "financial";
export type Decision = "allow" | "deny" | "needs_human_approval";

export interface GovernanceContext {
  organizationId: string;
  agentId: string;
  action: string;
  risk: Risk;
  estimatedCostCents: number;
  dailyCostLimitCents: number;
  spentTodayCents: number;
  hasConsent: boolean;
  policyEnabled: boolean;
  permissionGranted: boolean;
  killSwitchOn: boolean;
  requestedBy: string;
  approvedBy?: string;
  idempotencyKey: string;
  processedIdempotencyKeys?: ReadonlySet<string>;
  onCost?: (cost: {
    organizationId: string;
    agentId: string;
    action: string;
    costCents: number;
    idempotencyKey: string;
  }) => void;
  onLog?: (log: {
    organizationId: string;
    agentId: string;
    action: string;
    event: string;
    costCents: number;
    idempotencyKey: string;
  }) => void;
}

export function decideGovernedAction(input: GovernanceContext): Decision {
  if (!input.organizationId || !input.agentId || !input.action || !input.idempotencyKey) {
    return "deny";
  }
  if (input.processedIdempotencyKeys?.has(`${input.organizationId}:${input.idempotencyKey}`)) {
    return "deny";
  }
  if (input.killSwitchOn || !input.policyEnabled || !input.permissionGranted) return "deny";
  if (!input.hasConsent) return "deny";
  if (
    input.estimatedCostCents < 0 ||
    input.dailyCostLimitCents < 0 ||
    input.spentTodayCents < 0 ||
    input.spentTodayCents + input.estimatedCostCents > input.dailyCostLimitCents
  ) {
    return "deny";
  }
  if (
    (input.risk === "high" || input.risk === "financial") &&
    (!input.approvedBy || input.approvedBy === input.requestedBy)
  ) {
    return "needs_human_approval";
  }
  return "allow";
}

export function recordGovernedCost(context: GovernanceContext) {
  context.onCost?.({
    organizationId: context.organizationId,
    agentId: context.agentId,
    action: context.action,
    costCents: context.estimatedCostCents,
    idempotencyKey: context.idempotencyKey,
  });
  context.onLog?.({
    organizationId: context.organizationId,
    agentId: context.agentId,
    action: context.action,
    event: "completed",
    costCents: context.estimatedCostCents,
    idempotencyKey: context.idempotencyKey,
  });
}

export function externalActionsEnabled() {
  return process.env.JARVIS_GROWTH_EXTERNAL_ACTIONS === "enabled";
}

export interface WhatsAppGate {
  organizationId: string;
  leadId: string;
  requestedBy: string;
  approvedBy?: string;
  consent: {
    granted: boolean;
    optedOut: boolean;
    source?: string;
    capturedAt?: string;
    purpose?: string;
  };
  conversationWindowOpen: boolean;
  approvedTemplateName?: string;
  estimatedCostCents: number;
  dailyCostLimitCents: number;
  spentTodayCents: number;
  policyEnabled: boolean;
  permissionGranted: boolean;
  killSwitchOn: boolean;
  idempotencyKey: string;
  processedIdempotencyKeys?: ReadonlySet<string>;
}

export function evaluateWhatsAppGate(gate?: WhatsAppGate) {
  if (!gate) return { decision: "deny" as Decision, reason: "missing_governance" };
  if (gate.consent.optedOut) return { decision: "deny" as Decision, reason: "opted_out" };
  if (
    !gate.consent.granted ||
    !gate.consent.source ||
    !gate.consent.capturedAt ||
    !gate.consent.purpose
  ) {
    return { decision: "deny" as Decision, reason: "missing_consent_proof" };
  }
  if (!gate.conversationWindowOpen && !gate.approvedTemplateName) {
    return { decision: "deny" as Decision, reason: "missing_approved_template" };
  }
  const decision = decideGovernedAction({
    organizationId: gate.organizationId,
    agentId: "follow-up-agent",
    action: "whatsapp_follow_up",
    risk: "high",
    estimatedCostCents: gate.estimatedCostCents,
    dailyCostLimitCents: gate.dailyCostLimitCents,
    spentTodayCents: gate.spentTodayCents,
    hasConsent: true,
    policyEnabled: gate.policyEnabled,
    permissionGranted: gate.permissionGranted,
    killSwitchOn: gate.killSwitchOn,
    requestedBy: gate.requestedBy,
    approvedBy: gate.approvedBy,
    idempotencyKey: gate.idempotencyKey,
    processedIdempotencyKeys: gate.processedIdempotencyKeys,
  });
  return {
    decision,
    reason: decision === "allow" ? "allowed" : "governance_blocked",
  };
}

export interface TrafficGate {
  organizationId: string;
  adAccountOrganizationId: string;
  action: "create_campaign" | "pause_campaign" | "increase_budget";
  requestedBy: string;
  approvedBy?: string;
  estimatedCostCents: number;
  dailyCostLimitCents: number;
  spentTodayCents: number;
  policyEnabled: boolean;
  permissionGranted: boolean;
  killSwitchOn: boolean;
  idempotencyKey: string;
  processedIdempotencyKeys?: ReadonlySet<string>;
}

export function evaluateTrafficGate(gate?: TrafficGate) {
  if (!gate) return { decision: "deny" as Decision, reason: "missing_governance" };
  if (!gate.organizationId || gate.organizationId !== gate.adAccountOrganizationId) {
    return { decision: "deny" as Decision, reason: "ad_account_tenant_mismatch" };
  }
  const decision = decideGovernedAction({
    organizationId: gate.organizationId,
    agentId: "traffic-manager",
    action: gate.action,
    risk: "financial",
    estimatedCostCents: gate.estimatedCostCents,
    dailyCostLimitCents: gate.dailyCostLimitCents,
    spentTodayCents: gate.spentTodayCents,
    hasConsent: true,
    policyEnabled: gate.policyEnabled,
    permissionGranted: gate.permissionGranted,
    killSwitchOn: gate.killSwitchOn,
    requestedBy: gate.requestedBy,
    approvedBy: gate.approvedBy,
    idempotencyKey: gate.idempotencyKey,
    processedIdempotencyKeys: gate.processedIdempotencyKeys,
  });
  return {
    decision,
    reason: decision === "allow" ? "allowed" : "governance_blocked",
  };
}

export type GrowthTaskStatus =
  | "queued"
  | "running"
  | "completed"
  | "blocked"
  | "needs_human_approval"
  | "failed";

export interface GrowthTask extends GovernanceContext {
  id: string;
  status: GrowthTaskStatus;
  output?: string;
  error?: string;
}

/** Fila determinística local para demonstração e testes A/B. */
export class GrowthQueue {
  private readonly tasks = new Map<string, GrowthTask>();
  private readonly logs: Array<{ organizationId: string; taskId: string; event: string; costCents: number }> = [];
  private readonly costs: Array<{ organizationId: string; agentId: string; costCents: number; idempotencyKey: string }> = [];
  private sequence = 0;

  enqueue(input: GovernanceContext): GrowthTask {
    if (!input.organizationId || !input.idempotencyKey) {
      throw new Error("organizationId e idempotencyKey são obrigatórios.");
    }
    const key = `${input.organizationId}:${input.idempotencyKey}`;
    const existing = this.tasks.get(key);
    if (existing) return existing;
    const task: GrowthTask = { ...input, id: `growth-${++this.sequence}`, status: "queued" };
    this.tasks.set(key, task);
    this.logs.push({ organizationId: task.organizationId, taskId: task.id, event: "queued", costCents: 0 });
    return task;
  }

  processNext(organizationId: string, handler: (task: GrowthTask) => string): GrowthTask | null {
    const task = [...this.tasks.values()].find(
      (candidate) => candidate.organizationId === organizationId && candidate.status === "queued",
    );
    if (!task) return null;
    const spentTodayCents = this.costs
      .filter((cost) => cost.organizationId === organizationId)
      .reduce((total, cost) => total + cost.costCents, 0);
    const decision = decideGovernedAction({ ...task, spentTodayCents });
    if (decision !== "allow") {
      task.status = decision === "needs_human_approval" ? "needs_human_approval" : "blocked";
      this.logs.push({ organizationId, taskId: task.id, event: task.status, costCents: 0 });
      return task;
    }
    task.status = "running";
    try {
      task.output = handler(task);
      task.status = "completed";
      this.costs.push({
        organizationId,
        agentId: task.agentId,
        costCents: task.estimatedCostCents,
        idempotencyKey: task.idempotencyKey,
      });
      this.logs.push({
        organizationId,
        taskId: task.id,
        event: "completed",
        costCents: task.estimatedCostCents,
      });
    } catch (error) {
      task.status = "failed";
      task.error = error instanceof Error ? error.message : "Falha do agente.";
      this.logs.push({ organizationId, taskId: task.id, event: "failed", costCents: 0 });
    }
    return task;
  }

  listTasks(organizationId: string) {
    return [...this.tasks.values()].filter((task) => task.organizationId === organizationId);
  }

  listLogs(organizationId: string) {
    return this.logs.filter((log) => log.organizationId === organizationId);
  }

  totalCostCents(organizationId: string) {
    return this.costs
      .filter((cost) => cost.organizationId === organizationId)
      .reduce((total, cost) => total + cost.costCents, 0);
  }
}
