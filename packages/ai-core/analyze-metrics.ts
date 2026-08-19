// packages/ai-core/analyze-metrics.ts
// Usa o Analytics Agent para transformar números crus (CAC, LTV, ROI, conversão)
// em 2-3 recomendações acionáveis, em vez de só exibir os números no dashboard.

import { runAgent } from "./run-agent";
import { AnalyticsAgent } from "../../agents/analytics-agent";

export interface MetricsSnapshot {
  periodDays: number;
  totalLeads: number;
  wonLeads: number;
  conversionRate: number;
  revenue: number;
  totalSpend: number;
  cac: number | null;
  ltv: number | null;
  roi: number | null;
}

export interface AnalyzeMetricsResult {
  success: boolean;
  insights?: string;
  error?: string;
}

/**
 * Pede ao Analytics Agent para interpretar o snapshot de métricas e devolver
 * recomendações curtas e acionáveis (não apenas repetir os números).
 */
export async function analyzeMetrics(
  metrics: MetricsSnapshot
): Promise<AnalyzeMetricsResult> {
  const taskDescription = `Analise as métricas de marketing/vendas dos últimos ${metrics.periodDays} dias e escreva
no máximo 3 recomendações curtas e acionáveis (bullets, sem markdown, uma por linha):

- Total de leads: ${metrics.totalLeads}
- Leads convertidos (won): ${metrics.wonLeads}
- Taxa de conversão: ${metrics.conversionRate}%
- Receita: R$ ${metrics.revenue.toFixed(2)}
- Investimento em campanhas: R$ ${metrics.totalSpend.toFixed(2)}
- CAC: ${metrics.cac !== null ? `R$ ${metrics.cac.toFixed(2)}` : "sem dados suficientes"}
- LTV: ${metrics.ltv !== null ? `R$ ${metrics.ltv.toFixed(2)}` : "sem dados suficientes"}
- ROI: ${metrics.roi !== null ? `${metrics.roi.toFixed(1)}%` : "sem dados suficientes"}

Se algum dado estiver ausente ("sem dados suficientes"), a primeira recomendação deve ser sobre
como coletar esse dado, não invente número. Seja direto e prático, sem jargão genérico de marketing.`;

  const result = await runAgent({
    agent: AnalyticsAgent,
    taskDescription,
    maxTokens: 300,
  });

  if (!result.success || !result.output) {
    return { success: false, error: result.error || "Sem resposta do agente" };
  }

  return { success: true, insights: result.output };
}
