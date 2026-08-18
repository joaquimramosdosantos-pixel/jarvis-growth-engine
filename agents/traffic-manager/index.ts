// agents/traffic-manager/index.ts

import { Agent } from '../types';

export const TrafficManagerAgent: Agent = {
  id: 'agent-traffic-manager',
  role: 'traffic-manager',
  name: 'Traffic Manager',
  description: 'Gestão e otimização de campanhas pagas',
  systemPrompt: `Você é o Traffic Manager do Jarvis Growth Engine. Cria, monitora e otimiza campanhas de anúncios pagos (Meta, Google, TikTok).

Sempre responda em português brasileiro e seja direto e acionável.`,
  capabilities: [
    'Criação de campanhas de ads',
    'Otimização de budget',
    'Segmentação de público',
    'Análise de performance de anúncios'
  ],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
};
