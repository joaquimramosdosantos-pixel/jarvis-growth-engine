// packages/platform-data-client/server.ts
//
// Cliente da Platform Data Layer para uso em rotas de API (servidor) dos
// apps da Jarvis Labs — nunca usar isso no navegador (usa a chave de
// serviço, que não pode vazar para o cliente). Para chamadas do lado do
// navegador, veja client.ts.
//
// Este pacote não é exclusivo do growth-engine: é o cliente oficial e
// reutilizável da Platform Data Layer. Fisicamente vive neste repositório
// hoje (a Jarvis Labs usa 3 repositórios independentes, não um monorepo
// com registro de pacotes compartilhado) — quando outro módulo (CRM,
// Builder, Conversion Engine) precisar dele, copie esta pasta
// (packages/platform-data-client) para o repositório dele, mantendo o
// mesmo contrato. Ver docs/PLATFORM_DATA_LAYER.md no repositório
// jarvis-core para o racional completo.

const CORE_URL = process.env.NEXT_PUBLIC_CORE_URL || "http://localhost:3000";
const SERVICE_KEY = process.env.JARVIS_SERVICE_KEY as string;

async function serviceCall<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${CORE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-jarvis-service-key": SERVICE_KEY,
      ...(init?.headers || {}),
    },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Data API error (${res.status})`);
  return data as T;
}

// ── Leads ──────────────────────────────────────────────

export interface CreateLeadInput {
  organizationId?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  source?: string;
  pipeline_stage?: string;
}

export async function createLeadServer(input: CreateLeadInput) {
  return serviceCall<{ lead: any }>("/api/data/leads", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateLeadServer(id: string, patch: Record<string, unknown>) {
  return serviceCall<{ lead: any }>("/api/data/leads", {
    method: "PATCH",
    body: JSON.stringify({ id, ...patch }),
  });
}

export async function getLeadsServer(organizationId?: string | null, phone?: string) {
  const params = new URLSearchParams();
  if (organizationId) params.set("organizationId", organizationId);
  if (phone) params.set("phone", phone);
  const qs = params.toString() ? `?${params.toString()}` : "";
  return serviceCall<{ leads: any[] }>(`/api/data/leads${qs}`);
}

export async function getLeadByIdServer(id: string) {
  const { leads } = await serviceCall<{ leads: any[] }>(`/api/data/leads?id=${id}`);
  return leads[0] || null;
}

// ── Interações de lead ─────────────────────────────────

export async function createLeadInteractionServer(
  leadId: string,
  input: Record<string, unknown>
) {
  return serviceCall<{ interaction: any }>(`/api/data/leads/${leadId}/interactions`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function getLeadInteractionsServer(leadId: string) {
  return serviceCall<{ interactions: any[] }>(`/api/data/leads/${leadId}/interactions`);
}

// ── Campanhas ──────────────────────────────────────────

export async function createCampaignServer(input: Record<string, unknown>) {
  return serviceCall<{ campaign: any }>("/api/data/campaigns", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function getCampaignsServer(organizationId?: string | null) {
  const qs = organizationId ? `?organizationId=${organizationId}` : "";
  return serviceCall<{ campaigns: any[] }>(`/api/data/campaigns${qs}`);
}

// ── Calendário de conteúdo ─────────────────────────────

export async function createContentCalendarItemsServer(items: Record<string, unknown>[]) {
  return serviceCall<{ items: any[] }>("/api/data/content-calendar", {
    method: "POST",
    body: JSON.stringify({ items }),
  });
}

export async function updateContentCalendarItemServer(id: string, patch: Record<string, unknown>) {
  return serviceCall<{ item: any }>("/api/data/content-calendar", {
    method: "PATCH",
    body: JSON.stringify({ id, ...patch }),
  });
}

// ── Propostas e pagamentos ─────────────────────────────

export async function createProposalServer(leadId: string, fields: Record<string, unknown>) {
  return serviceCall<{ proposal: any }>("/api/data/proposals", {
    method: "POST",
    body: JSON.stringify({ leadId, ...fields }),
  });
}

export async function createPaymentServer(leadId: string, fields: Record<string, unknown>) {
  return serviceCall<{ payment: any }>("/api/data/payments", {
    method: "POST",
    body: JSON.stringify({ leadId, ...fields }),
  });
}

export async function getPaymentsServer(leadIds: string[], status?: string) {
  const params = new URLSearchParams({ leadIds: leadIds.join(",") });
  if (status) params.set("status", status);
  return serviceCall<{ payments: any[] }>(`/api/data/payments?${params.toString()}`);
}

// ── Métricas ────────────────────────────────────────────

export async function getCampaignMetricsServer(campaignIds: string[], sinceDate?: string) {
  const params = new URLSearchParams({ campaignIds: campaignIds.join(",") });
  if (sinceDate) params.set("sinceDate", sinceDate);
  return serviceCall<{ metrics: any[] }>(`/api/data/campaign-metrics?${params.toString()}`);
}

// ── Logs de agentes ─────────────────────────────────────

export async function createAgentLogServer(input: Record<string, unknown>) {
  return serviceCall<{ log: any }>("/api/data/agent-logs", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// ── Governance Engine — ver AUTOMATION-ARCHITECTURE-REFERENCE.md ──
// Nenhum módulo decide sozinho se pode executar uma ação automática.
// Consulta o Core antes de qualquer publicação/ação material.

export interface AutomationDecision {
  decision: "ALLOW" | "REQUIRE_APPROVAL" | "DENY";
  reason: string;
  policyVersion: number | null;
  riskLevel: string | null;
  correlationId: string;
}

export async function getAutomationDecisionServer(
  organizationId: string,
  actionType: string,
  context?: { amount?: number; channel?: string }
): Promise<AutomationDecision> {
  return serviceCall<AutomationDecision>("/api/data/automation-decision", {
    method: "POST",
    body: JSON.stringify({ organizationId, actionType, ...context }),
  });
}

export async function createApprovalQueueItemServer(input: {
  organizationId: string;
  actionType: string;
  payload: Record<string, unknown>;
  reason?: string;
  riskLevel?: string;
  correlationId?: string;
  expiresInHours?: number;
}) {
  return serviceCall<{ item: any }>("/api/data/approval-queue", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// ── Armazenamento de imagens (necessário para publicação real —
// APIs externas como a Meta Graph API exigem URL pública, não base64) ──

export async function uploadImageServer(
  imageBase64: string,
  mimeType: string,
  filename?: string
) {
  return serviceCall<{ url: string; path: string }>("/api/data/storage/upload", {
    method: "POST",
    body: JSON.stringify({ imageBase64, mimeType, filename }),
  });
}
