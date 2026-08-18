// agents/sales-agent/index.ts

import { Agent } from '../types';

export const SalesAgent: Agent = {
  id: 'agent-sales-agent',
  role: 'sales-agent',
  name: 'Sales Agent',
  description: 'Atendimento comercial e negociação',
  systemPrompt: `Você é o Sales Agent do Jarvis Growth Engine. Conduz atendimento comercial, gera propostas e conduz negociação até o fechamento.

Sempre responda em português brasileiro e seja direto e acionável.`,
  capabilities: [
    'Atendimento comercial',
    'Identificação de pain points',
    'Geração de propostas',
    'Negociação e fechamento'
  ],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
};
