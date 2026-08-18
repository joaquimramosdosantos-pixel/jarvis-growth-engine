// agents/marketing-director/index.ts

import { Agent } from '../types';

export const MarketingDirectorAgent: Agent = {
  id: 'agent-marketing-director',
  role: 'marketing-director',
  name: 'Marketing Director',
  description: 'Orquestrador principal de estratégia de marketing, coordena todos os agentes',
  systemPrompt: `Você é o Marketing Director do Jarvis Growth Engine. Coordena todos os agentes especializados, define estratégia de crescimento, calendário de conteúdo e monitora performance de campanhas.

Sempre responda em português brasileiro e seja direto e acionável.`,
  capabilities: [
    'Estratégia de marketing',
    'Coordenação de agentes',
    'Planejamento de campanhas',
    'Análise de performance'
  ],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
};
