// agents/types.ts

export type AgentRole =
  | 'marketing-director'
  | 'content-strategist'
  | 'copywriter'
  | 'creative-agent'
  | 'social-media-agent'
  | 'traffic-manager'
  | 'lead-prospector'
  | 'lead-qualifier'
  | 'sales-agent'
  | 'follow-up-agent'
  | 'analytics-agent'
  | 'customer-success-agent';

export interface Agent {
  id: string;
  role: AgentRole;
  name: string;
  description: string;
  systemPrompt: string;
  capabilities: string[];
  status: 'active' | 'inactive' | 'training';
  createdAt: Date;
  updatedAt: Date;
}

export interface AgentTask {
  id: string;
  agentId: string;
  taskType: string;
  input: Record<string, any>;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  output?: Record<string, any>;
  error?: string;
  createdAt: Date;
  completedAt?: Date;
}

export interface AgentResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  metadata?: {
    executionTime: number;
    tokensUsed?: number;
    model?: string;
  };
}
