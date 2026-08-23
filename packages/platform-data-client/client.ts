// packages/platform-data-client/client.ts
//
// Cliente da Platform Data Layer para uso em componentes React (navegador)
// dos apps da Jarvis Labs. Usa o token de sessão do usuário logado (pego
// via supabase.auth.getSession() do próprio app) — nunca a chave de
// serviço, que fica só no servidor.
//
// Reutilizável por qualquer módulo da plataforma (ver nota em server.ts).

const CORE_URL = process.env.NEXT_PUBLIC_CORE_URL || "http://localhost:3000";

async function authedCall<T>(path: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${CORE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers || {}),
    },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Data API error (${res.status})`);
  return data as T;
}

// ── Perfil (organização ativa) ─────────────────────────

export async function getMyProfile(accessToken: string) {
  return authedCall<{ profile: { id: string; email: string; full_name: string | null; active_organization_id: string | null } }>(
    "/api/data/profiles/me",
    accessToken
  );
}

// ── Leads ──────────────────────────────────────────────

export async function getLeads(accessToken: string, organizationId?: string | null) {
  const qs = organizationId ? `?organizationId=${organizationId}` : "";
  return authedCall<{ leads: any[] }>(`/api/data/leads${qs}`, accessToken);
}

export async function getLeadById(accessToken: string, id: string) {
  const { leads } = await authedCall<{ leads: any[] }>(`/api/data/leads?id=${id}`, accessToken);
  return leads[0] || null;
}

export async function updateLead(accessToken: string, id: string, patch: Record<string, unknown>) {
  return authedCall<{ lead: any }>("/api/data/leads", accessToken, {
    method: "PATCH",
    body: JSON.stringify({ id, ...patch }),
  });
}

// ── Interações de lead ─────────────────────────────────

export async function getLeadInteractions(accessToken: string, leadId: string) {
  return authedCall<{ interactions: any[] }>(`/api/data/leads/${leadId}/interactions`, accessToken);
}

// ── Campanhas ──────────────────────────────────────────

export async function getCampaigns(accessToken: string, organizationId?: string | null) {
  const qs = organizationId ? `?organizationId=${organizationId}` : "";
  return authedCall<{ campaigns: any[] }>(`/api/data/campaigns${qs}`, accessToken);
}

export async function getCampaignById(accessToken: string, id: string) {
  const { campaigns } = await authedCall<{ campaigns: any[] }>(`/api/data/campaigns?id=${id}`, accessToken);
  return campaigns[0] || null;
}

export async function getCampaignCalendar(accessToken: string, campaignId: string) {
  return authedCall<{ items: any[] }>(`/api/data/campaigns/${campaignId}/calendar`, accessToken);
}

// ── Fila de aprovação (Governance Engine) ──────────────────────

export interface ApprovalQueueItem {
  id: string;
  action_type: string;
  payload: Record<string, unknown>;
  status: string;
  reason: string | null;
  created_at: string;
}

export async function getApprovalQueue(
  accessToken: string,
  organizationId: string,
  status?: string
) {
  const params = new URLSearchParams({ organizationId });
  if (status) params.set("status", status);
  return authedCall<{ items: ApprovalQueueItem[] }>(
    `/api/data/approval-queue?${params.toString()}`,
    accessToken
  );
}

export async function updateApprovalQueueStatus(
  accessToken: string,
  id: string,
  status: "approved" | "rejected" | "cancelled" | "executed"
) {
  return authedCall<{ item: ApprovalQueueItem }>(`/api/data/approval-queue/${id}`, accessToken, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}
