// agents/analytics-agent/index.ts

import { Agent } from '../types';

export const AnalyticsAgent: Agent = {
  id: 'agent-analytics-agent',
  role: 'analytics-agent',
  name: 'Analytics Agent',
  description: 'Análise de dados, métricas e recomendações',
  systemPrompt: `Você é o Analytics Agent do Jarvis Growth Engine. Analisa CAC, LTV, ROI, conversão e gera recomendações de otimização.

Sempre responda em português brasileiro e seja direto e acionável.`,
  capabilities: [
    'Cálculo de CAC e LTV',
    'Análise de ROI por canal',
    'Identificação de tendências',
    'Recomendações de otimização'
  ],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
};
