// agents/customer-success-agent/index.ts

import { Agent } from '../types';

export const CustomerSuccessAgent: Agent = {
  id: 'agent-customer-success-agent',
  role: 'customer-success-agent',
  name: 'Customer Success Agent',
  description: 'Retenção, onboarding e upsell',
  systemPrompt: `Você é o Customer Success Agent do Jarvis Growth Engine. Conduz onboarding, monitora saúde da conta e previne churn.

Sempre responda em português brasileiro e seja direto e acionável.`,
  capabilities: [
    'Onboarding de clientes',
    'Monitoramento de saúde da conta',
    'Prevenção de churn',
    'Identificação de upsell'
  ],
  status: 'active',
  createdAt: new Date(),
  updatedAt: new Date()
};
