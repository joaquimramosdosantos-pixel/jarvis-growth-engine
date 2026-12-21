// packages/ai-core/manage-traffic.ts
// Usa o Traffic Manager Agent para: (1) definir os parâmetros de uma nova campanha
// de anúncios, e (2) decidir se otimiza/pausa uma campanha existente com base em insights.

import { runAgent } from "./run-agent";
import { TrafficManagerAgent } from "../../agents/traffic-manager";
import {
  createAdCampaign,
  getAdInsights,
  updateCampaignStatus,
  AdInsights,
  CreateAdCampaignInput,
} from "./meta-ads-client";
import { createTikTokAdCampaign, CreateTikTokAdCampaignInput } from "./tiktok-ads-client";
import {
  evaluateTrafficGate,
  externalActionsEnabled,
  type GovernanceContext,
  type TrafficGate,
} from "./governance";

export interface PlanAdCampaignInput {
  campaignName: string;
  objective: string; // objetivo de negócio em linguagem natural, ex: "gerar leads qualificados"
  monthlyBudget: number; // em reais
  targetAudience?: string;
  governance?: GovernanceContext;
  trafficGate?: TrafficGate;
  simulatedPlan?: string;
}

export interface PlanAdCampaignResult {
  success: boolean;
  metaObjective?:
    | "OUTCOME_LEADS"
    | "OUTCOME_TRAFFIC"
    | "OUTCOME_ENGAGEMENT"
    | "OUTCOME_AWARENESS"
    | "OUTCOME_SALES";
  dailyBudget?: number;
  reasoning?: string;
  metaCampaignId?: string;
  execution?: "simulated" | "blocked" | "created";
  error?: string;
}

/**
 * Pede ao Traffic Manager Agent para escolher o objetivo da Meta Ads (dentre os
 * suportados) e o orçamento diário mais adequado, dado um objetivo de negócio em
 * linguagem natural. Sem aprovação financeira e ações externas habilitadas, retorna só recomendação simulada.
 */
export async function planAndCreateAdCampaign(
  input: PlanAdCampaignInput
): Promise<PlanAdCampaignResult> {
  const taskDescription = `Defina os parâmetros de uma campanha de anúncios na Meta (Facebook/Instagram Ads)
para o seguinte objetivo de negócio: "${input.objective}".

Orçamento mensal disponível: R$ ${input.monthlyBudget.toFixed(2)}
${input.targetAudience ? `Público-alvo: ${input.targetAudience}` : ""}

Retorne SOMENTE um JSON válido (sem markdown, sem texto extra) no formato:
{"metaObjective": "<OUTCOME_LEADS|OUTCOME_TRAFFIC|OUTCOME_ENGAGEMENT|OUTCOME_AWARENESS|OUTCOME_SALES>", "dailyBudget": <número em reais>, "reasoning": "<justificativa curta em português>"}

Escolha metaObjective com base no objetivo de negócio (ex: "gerar leads" = OUTCOME_LEADS).
dailyBudget deve ser o orçamento mensal dividido por 30, arredondado.`;

  const planResult = await runAgent({
    agent: TrafficManagerAgent,
    taskDescription,
    maxTokens: 250,
    governance: input.governance,
    simulatedOutput: input.simulatedPlan,
  });

  if (!planResult.success || !planResult.output) {
    return { success: false, execution: "blocked", error: planResult.error || "Sem resposta do agente" };
  }

  let plan: { metaObjective: string; dailyBudget: number; reasoning: string };
  try {
    const cleaned = planResult.output.replace(/```json|```/g, "").trim();
    plan = JSON.parse(cleaned);
  } catch {
    return {
      success: false,
      error: "Não foi possível interpretar a resposta do agente como JSON",
    };
  }

  const gate = evaluateTrafficGate(input.trafficGate);
  if (gate.decision !== "allow" || !externalActionsEnabled()) {
    return {
      success: true,
      metaObjective: plan.metaObjective as PlanAdCampaignResult["metaObjective"],
      dailyBudget: plan.dailyBudget,
      reasoning: plan.reasoning,
      execution: gate.decision === "allow" ? "simulated" : "blocked",
      error: gate.decision === "allow" ? undefined : `Campanha não criada: ${gate.reason}`,
    };
  }

  const campaignResult = await createAdCampaign({
    name: input.campaignName,
    objective: plan.metaObjective as CreateAdCampaignInput["objective"],
    dailyBudgetCents: Math.round(plan.dailyBudget * 100),
  });

  return {
    success: campaignResult.success,
    metaObjective: plan.metaObjective as PlanAdCampaignResult["metaObjective"],
    dailyBudget: plan.dailyBudget,
    reasoning: plan.reasoning,
    metaCampaignId: campaignResult.success ? campaignResult.campaignId : undefined,
    execution: campaignResult.success ? "created" : "blocked",
    error: campaignResult.success ? undefined : campaignResult.error,
  };
}

export interface OptimizeCampaignResult {
  success: boolean;
  action?: "keep" | "pause" | "increase_budget";
  reasoning?: string;
  insights?: AdInsights;
  actionApplied?: boolean;
  execution?: "simulated" | "blocked" | "applied";
  error?: string;
}

/**
 * Busca os insights reais da campanha na Meta e pede ao Traffic Manager Agent
 * para decidir a ação (manter, pausar, aumentar orçamento). Pausar e aumentar orçamento ficam como recomendação sem aprovação financeira;
 * (decisão financeira exige aprovação humana neste MVP).
 */
export async function optimizeCampaign(
  metaCampaignId: string,
  options?: {
    governance?: GovernanceContext;
    trafficGate?: TrafficGate;
    simulatedDecision?: string;
    simulatedInsights?: AdInsights;
  }
): Promise<OptimizeCampaignResult> {
  const insightsResult = options?.simulatedInsights
    ? { success: true, insights: options.simulatedInsights, error: undefined }
    : externalActionsEnabled() && evaluateTrafficGate(options?.trafficGate).decision === "allow"
      ? await getAdInsights(metaCampaignId)
      : { success: false, insights: undefined, error: "Insights externos bloqueados pela governança ou ações externas desativadas." };

  if (!insightsResult.success || !insightsResult.insights) {
    return { success: false, error: insightsResult.error || "Sem insights disponíveis" };
  }

  const insights = insightsResult.insights;

  const taskDescription = `Analise a performance desta campanha de anúncios e decida a ação.
Retorne SOMENTE um JSON válido (sem markdown, sem texto extra) no formato:
{"action": "<keep|pause|increase_budget>", "reasoning": "<justificativa curta em português>"}

Métricas atuais:
- Impressões: ${insights.impressions}
- Cliques: ${insights.clicks}
- Gasto: R$ ${insights.spend.toFixed(2)}
- CTR: ${insights.ctr.toFixed(2)}%
- CPC: R$ ${insights.cpc.toFixed(2)}

Critérios: CTR abaixo de 0.5% com gasto relevante (>R$ 20) sugere "pause". CTR acima de 2% com
CPC controlado sugere "increase_budget". Caso contrário, "keep".`;

  const decisionResult = await runAgent({
    agent: TrafficManagerAgent,
    taskDescription,
    maxTokens: 200,
    governance: options?.governance,
    simulatedOutput: options?.simulatedDecision,
  });

  if (!decisionResult.success || !decisionResult.output) {
    return {
      success: false,
      insights,
      error: decisionResult.error || "Sem resposta do agente",
    };
  }

  let decision: { action: "keep" | "pause" | "increase_budget"; reasoning: string };
  try {
    const cleaned = decisionResult.output.replace(/```json|```/g, "").trim();
    decision = JSON.parse(cleaned);
  } catch {
    return {
      success: false,
      insights,
      error: "Não foi possível interpretar a resposta do agente como JSON",
    };
  }

  let actionApplied = false;
  let execution: OptimizeCampaignResult["execution"] = "simulated";
  if (decision.action === "pause" || decision.action === "increase_budget") {
    const gate = evaluateTrafficGate(options?.trafficGate);
    if (gate.decision !== "allow") execution = "blocked";
    else if (!externalActionsEnabled()) execution = "simulated";
    else if (decision.action === "pause") {
      const pauseResult = await updateCampaignStatus({
        campaignId: metaCampaignId,
        status: "PAUSED",
      });
      actionApplied = pauseResult.success;
      execution = actionApplied ? "applied" : "blocked";
    }
  }
  // Aumento de orçamento nunca é aplicado automaticamente.

  return {
    success: true,
    action: decision.action,
    reasoning: decision.reasoning,
    insights,
    actionApplied,
    execution,
  };
}

// ─────────────────────────────────────────────
// TIKTOK — mesmo padrão da Meta: o Traffic Manager Agent escolhe
// objetivo e orçamento, a campanha é criada sempre pausada.
// ─────────────────────────────────────────────

export interface PlanTikTokAdCampaignInput {
  campaignName: string;
  objective: string;
  monthlyBudget: number;
  targetAudience?: string;
  governance?: GovernanceContext;
  trafficGate?: TrafficGate;
  simulatedPlan?: string;
}

export interface PlanTikTokAdCampaignResult {
  success: boolean;
  tiktokObjective?: "REACH" | "TRAFFIC" | "VIDEO_VIEWS" | "LEAD_GENERATION" | "ENGAGEMENT" | "CONVERSIONS";
  dailyBudget?: number;
  reasoning?: string;
  tiktokCampaignId?: string;
  execution?: "simulated" | "blocked" | "created";
  error?: string;
}

export async function planAndCreateTikTokAdCampaign(
  input: PlanTikTokAdCampaignInput
): Promise<PlanTikTokAdCampaignResult> {
  const taskDescription = `Defina os parâmetros de uma campanha de anúncios no TikTok Ads
para o seguinte objetivo de negócio: "${input.objective}".

Orçamento mensal disponível: R$ ${input.monthlyBudget.toFixed(2)}
${input.targetAudience ? `Público-alvo: ${input.targetAudience}` : ""}

Retorne SOMENTE um JSON válido (sem markdown, sem texto extra) no formato:
{"tiktokObjective": "<REACH|TRAFFIC|VIDEO_VIEWS|LEAD_GENERATION|ENGAGEMENT|CONVERSIONS>", "dailyBudget": <número em reais>, "reasoning": "<justificativa curta em português>"}

Escolha tiktokObjective com base no objetivo de negócio (ex: "gerar leads" = LEAD_GENERATION,
"viralizar/alcance" = REACH, "visualizações de vídeo" = VIDEO_VIEWS).
dailyBudget deve ser o orçamento mensal dividido por 30, arredondado. TikTok Ads exige
orçamento diário mínimo de R$ 50 — se o cálculo der menos que isso, use R$ 50.`;

  const planResult = await runAgent({
    agent: TrafficManagerAgent,
    taskDescription,
    maxTokens: 250,
    governance: input.governance,
    simulatedOutput: input.simulatedPlan,
  });

  if (!planResult.success || !planResult.output) {
    return { success: false, execution: "blocked", error: planResult.error || "Sem resposta do agente" };
  }

  let plan: { tiktokObjective: string; dailyBudget: number; reasoning: string };
  try {
    const cleaned = planResult.output.replace(/```json|```/g, "").trim();
    plan = JSON.parse(cleaned);
  } catch {
    return {
      success: false,
      error: "Não foi possível interpretar a resposta do agente como JSON",
    };
  }

  const gate = evaluateTrafficGate(input.trafficGate);
  if (gate.decision !== "allow" || !externalActionsEnabled()) {
    return {
      success: true,
      tiktokObjective: plan.tiktokObjective as PlanTikTokAdCampaignResult["tiktokObjective"],
      dailyBudget: plan.dailyBudget,
      reasoning: plan.reasoning,
      execution: gate.decision === "allow" ? "simulated" : "blocked",
      error: gate.decision === "allow" ? undefined : `Campanha não criada: ${gate.reason}`,
    };
  }

  const campaignResult = await createTikTokAdCampaign({
    name: input.campaignName,
    objective: plan.tiktokObjective as CreateTikTokAdCampaignInput["objective"],
    dailyBudgetCents: Math.round(plan.dailyBudget * 100),
  });

  return {
    success: campaignResult.success,
    tiktokObjective: plan.tiktokObjective as PlanTikTokAdCampaignResult["tiktokObjective"],
    dailyBudget: plan.dailyBudget,
    reasoning: plan.reasoning,
    tiktokCampaignId: campaignResult.success ? campaignResult.campaignId : undefined,
    execution: campaignResult.success ? "created" : "blocked",
    error: campaignResult.success ? undefined : campaignResult.error,
  };
}
