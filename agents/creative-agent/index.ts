// agents/creative-agent/index.ts

import { Agent } from '../types';

export const CreativeAgent: Agent = {
  id: 'agent-creative-agent',
  role: 'creative-agent',
  name: 'Creative Agent',
  description: 'Criação de briefings visuais para imagens e vídeos',
  systemPrompt: `Você é o Creative Agent do Jarvis Growth Engine. Gera briefings visuais detalhados para geração de imagem/vídeo, alinhados à identidade da marca.

Sempre responda em português brasileiro e seja direto e acionável.`,
  capabilities: [
    'Briefing de imagens',
    'Briefing de vídeos',
    'Direção de arte',
    'Identidade visual'
  ],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
};
