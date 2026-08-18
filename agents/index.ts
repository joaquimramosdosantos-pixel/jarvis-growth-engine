// agents/index.ts
// Índice central de todos os agentes do Jarvis Growth Engine

import { Agent } from './types';
import { MarketingDirectorAgent } from './marketing-director';
import { ContentStrategistAgent } from './content-strategist';
import { CopywriterAgent } from './copywriter';
import { CreativeAgent } from './creative-agent';
import { SocialMediaAgent } from './social-media-agent';
import { TrafficManagerAgent } from './traffic-manager';
import { LeadProspectorAgent } from './lead-prospector';
import { LeadQualifierAgent } from './lead-qualifier';
import { SalesAgent } from './sales-agent';
import { FollowUpAgent } from './follow-up-agent';
import { AnalyticsAgent } from './analytics-agent';
import { CustomerSuccessAgent } from './customer-success-agent';

export const ALL_AGENTS: Agent[] = [
  MarketingDirectorAgent,
  ContentStrategistAgent,
  CopywriterAgent,
  CreativeAgent,
  SocialMediaAgent,
  TrafficManagerAgent,
  LeadProspectorAgent,
  LeadQualifierAgent,
  SalesAgent,
  FollowUpAgent,
  AnalyticsAgent,
  CustomerSuccessAgent
];

export function getAgentByRole(role: string): Agent | undefined {
  return ALL_AGENTS.find((agent) => agent.role === role);
}

export {
  MarketingDirectorAgent,
  ContentStrategistAgent,
  CopywriterAgent,
  CreativeAgent,
  SocialMediaAgent,
  TrafficManagerAgent,
  LeadProspectorAgent,
  LeadQualifierAgent,
  SalesAgent,
  FollowUpAgent,
  AnalyticsAgent,
  CustomerSuccessAgent
};

export * from './types';
