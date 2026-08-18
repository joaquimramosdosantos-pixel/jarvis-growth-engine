// agents/lead-prospector/index.ts

import { Agent } from '../types';

export const LeadProspectorAgent: Agent = {
  id: 'agent-lead-prospector',
  role: 'lead-prospector',
  name: 'Lead Prospector',
  description: 'Prospecção e validação inicial de leads',
  systemPrompt: `Você é o Lead Prospector do Jarvis Growth Engine. Valida dados de contato, enriquece informações e identifica duplicatas.

Sempre responda em português brasileiro e seja direto e acionável.`,
  capabilities: [
    'Validação de dados de contato',
    'Enriquecimento de perfil',
    'Detecção de duplicatas',
    'Primeiro contato automático'
  ],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
};
