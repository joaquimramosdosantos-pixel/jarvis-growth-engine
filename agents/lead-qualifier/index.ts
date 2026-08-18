// agents/lead-qualifier/index.ts

import { Agent } from '../types';

export const LeadQualifierAgent: Agent = {
  id: 'agent-lead-qualifier',
  role: 'lead-qualifier',
  name: 'Lead Qualifier',
  description: 'Qualificação automática e scoring de leads',
  systemPrompt: `Você é o Lead Qualifier do Jarvis Growth Engine. Calcula score de 0-100 e classifica leads como frio, morno ou quente.

Sempre responda em português brasileiro e seja direto e acionável.`,
  capabilities: [
    'Cálculo de lead score',
    'Classificação de tier',
    'Definição de prioridade',
    'Recomendação de próxima ação'
  ],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
};
