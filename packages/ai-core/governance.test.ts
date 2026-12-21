import { describe, expect, it } from "vitest";

import { GrowthQueue, type GovernanceContext } from "./governance";
import { planAndCreateAdCampaign, optimizeCampaign } from "./manage-traffic";
import { runAgent } from "./run-agent";
import { sendWhatsAppMessage } from "./whatsapp-client";

const governance: GovernanceContext = {
  organizationId: "org-a",
  agentId: "lead-qualifier",
  action: "qualify",
  risk: "low",
  estimatedCostCents: 2,
  dailyCostLimitCents: 100,
  spentTodayCents: 0,
  hasConsent: true,
  policyEnabled: true,
  permissionGranted: true,
  killSwitchOn: false,
  requestedBy: "agent-requester",
  idempotencyKey: "org-a:lead:qualify:v1",
};

describe("Growth governance", () => {
  it("blocks runAgent without governance and simulates with cost/log", async () => {
    const agent = { role: "lead-qualifier", name: "Lead Qualifier", systemPrompt: "test" };
    await expect(runAgent({ agent, taskDescription: "qualify" })).resolves.toMatchObject({
      success: false,
      decision: "deny",
      externalCallMade: false,
    });

    const costs: unknown[] = [];
    const logs: unknown[] = [];
    await expect(
      runAgent({
        agent,
        taskDescription: "qualify",
        simulatedOutput: "qualified",
        governance: { ...governance, onCost: (cost) => costs.push(cost), onLog: (log) => logs.push(log) },
      }),
    ).resolves.toMatchObject({ success: true, costCents: 2, externalCallMade: false });
    expect(costs).toHaveLength(1);
    expect(logs).toHaveLength(1);
  });

  it("blocks WhatsApp without consent proof and simulates only with full gate", async () => {
    await expect(sendWhatsAppMessage({ to: "5500000000000", message: "oi" })).resolves.toMatchObject({
      success: false,
      delivery: "blocked",
      externalMessageSent: false,
    });
    await expect(
      sendWhatsAppMessage({
        to: "5500000000000",
        message: "oi",
        gate: {
          organizationId: "org-a",
          leadId: "lead-a",
          requestedBy: "agent",
          approvedBy: "human",
          consent: {
            granted: true,
            optedOut: false,
            source: "synthetic-form",
            capturedAt: "2026-12-21T12:00:00.000Z",
            purpose: "follow_up",
          },
          conversationWindowOpen: false,
          approvedTemplateName: "synthetic_follow_up_v1",
          estimatedCostCents: 5,
          dailyCostLimitCents: 100,
          spentTodayCents: 0,
          policyEnabled: true,
          permissionGranted: true,
          killSwitchOn: false,
          idempotencyKey: "wa-1",
        },
      }),
    ).resolves.toMatchObject({ success: true, delivery: "simulated", externalMessageSent: false });
  });

  it("does not create or pause traffic campaigns without financial approval", async () => {
    const trafficGovernance = { ...governance, agentId: "traffic-manager", action: "plan_campaign" };
    await expect(
      planAndCreateAdCampaign({
        campaignName: "Demo",
        objective: "leads",
        monthlyBudget: 300,
        governance: trafficGovernance,
        simulatedPlan: '{"metaObjective":"OUTCOME_LEADS","dailyBudget":10,"reasoning":"demo"}',
      }),
    ).resolves.toMatchObject({ success: true, execution: "blocked" });

    await expect(
      optimizeCampaign("campaign-demo", {
        governance: trafficGovernance,
        simulatedDecision: '{"action":"pause","reasoning":"demo"}',
        simulatedInsights: {
          campaignId: "campaign-demo",
          impressions: 100,
          clicks: 0,
          spend: 30,
          ctr: 0,
          cpc: 0,
        },
      }),
    ).resolves.toMatchObject({ success: true, action: "pause", actionApplied: false, execution: "blocked" });
  });

  it("isolates queue A/B, deduplicates and enforces daily cost cap", () => {
    const queue = new GrowthQueue();
    expect(queue.enqueue(governance).id).toBe(queue.enqueue(governance).id);
    queue.enqueue({ ...governance, organizationId: "org-b" });
    queue.enqueue({ ...governance, idempotencyKey: "too-expensive", estimatedCostCents: 101 });
    queue.processNext("org-a", () => "ok");
    const blocked = queue.processNext("org-a", () => "should-not-run");

    expect(queue.listTasks("org-a")).toHaveLength(2);
    expect(queue.listTasks("org-b")[0]?.status).toBe("queued");
    expect(blocked?.status).toBe("blocked");
    expect(queue.totalCostCents("org-a")).toBe(2);
    expect(queue.totalCostCents("org-b")).toBe(0);
    expect(queue.listLogs("org-a").every((log) => log.organizationId === "org-a")).toBe(true);
  });
});
