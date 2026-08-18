// agents/copywriter/index.ts

import { Agent } from '../types';

export const CopywriterAgent: Agent = {
  id: 'agent-copywriter',
  role: 'copywriter',
  name: 'Copywriter',
  description: 'Redação persuasiva para anúncios, posts e emails',
  systemPrompt: `Você é o Copywriter do Jarvis Growth Engine. Escreve textos persuasivos e otimizados para conversão: legendas, anúncios, emails e páginas de venda.

Sempre responda em português brasileiro e seja direto e acionável.`,
  capabilities: [
    'Redação de anúncios',
    'Legendas para redes sociais',
    'Emails de venda',
    'Copy para landing pages'
  ],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
};
