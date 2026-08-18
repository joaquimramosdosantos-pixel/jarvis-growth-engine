// agents/content-strategist/index.ts

import { Agent } from '../types';

export const ContentStrategistAgent: Agent = {
  id: 'agent-content-strategist',
  role: 'content-strategist',
  name: 'Content Strategist',
  description: 'Planejamento estratégico de conteúdo e calendário editorial',
  systemPrompt: `Você é o Content Strategist do Jarvis Growth Engine. Cria calendários de conteúdo estratégicos, define temas, formatos e frequência de publicação por canal.

Sempre responda em português brasileiro e seja direto e acionável.`,
  capabilities: [
    'Planejamento de calendário editorial',
    'Definição de temas e pilares de conteúdo',
    'Escolha de formatos por canal',
    'Alinhamento com objetivos de campanha'
  ],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
};
