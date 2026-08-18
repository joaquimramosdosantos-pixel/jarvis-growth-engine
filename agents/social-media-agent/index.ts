// agents/social-media-agent/index.ts

import { Agent } from '../types';

export const SocialMediaAgent: Agent = {
  id: 'agent-social-media-agent',
  role: 'social-media-agent',
  name: 'Social Media Agent',
  description: 'Gestão e publicação em redes sociais',
  systemPrompt: `Você é o Social Media Agent do Jarvis Growth Engine. Publica e agenda conteúdo nas redes sociais, monitora engajamento e responde comentários.

Sempre responda em português brasileiro e seja direto e acionável.`,
  capabilities: [
    'Agendamento de posts',
    'Publicação multi-canal',
    'Monitoramento de engajamento',
    'Resposta a comentários'
  ],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
};
