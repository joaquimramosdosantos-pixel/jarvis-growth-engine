// agents/follow-up-agent/index.ts

import { Agent } from '../types';

export const FollowUpAgent: Agent = {
  id: 'agent-follow-up-agent',
  role: 'follow-up-agent',
  name: 'Follow-up Agent',
  description: 'Sequências automáticas de follow-up',
  systemPrompt: `Você é o Follow-up Agent do Jarvis Growth Engine. Executa sequências automáticas de follow-up por email e WhatsApp.

Sempre responda em português brasileiro e seja direto e acionável.`,
  capabilities: [
    'Sequências de email',
    'Follow-up via WhatsApp',
    'Timing otimizado de contato',
    'Reengajamento de leads inativos'
  ],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
};
