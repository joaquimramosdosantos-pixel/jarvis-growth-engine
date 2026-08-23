// app/aprovacoes/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { getMyProfile, getApprovalQueue, updateApprovalQueueStatus, ApprovalQueueItem } from "@jarvis/platform-data-client";
import AppSwitcher from "@/components/AppSwitcher";

const CORE_URL = process.env.NEXT_PUBLIC_CORE_URL || "http://localhost:3000";

interface CarouselPayload {
  channel: "instagram" | "facebook";
  caption: string;
  topic?: string;
  slideImages: { slideNumber: number; imageDataUri: string }[];
}

export default function ApprovalsPage() {
  const router = useRouter();
  const [items, setItems] = useState<ApprovalQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load(token: string, orgId: string) {
    try {
      const { items: data } = await getApprovalQueue(token, orgId, "pending");
      setItems(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar aprovações");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function init() {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        router.push("/login");
        return;
      }
      setAccessToken(token);

      try {
        const { profile } = await getMyProfile(token);
        if (!profile.active_organization_id) {
          window.location.href = `${CORE_URL}/onboarding`;
          return;
        }
        setOrganizationId(profile.active_organization_id);
        await load(token, profile.active_organization_id);
      } catch {
        setLoading(false);
      }
    }
    init();
  }, [router]);

  async function handleApprove(item: ApprovalQueueItem) {
    if (!accessToken) return;
    setProcessingId(item.id);
    setError(null);

    try {
      const payload = item.payload as unknown as CarouselPayload;

      // Executa a publicação de verdade agora — a aprovação humana já aconteceu
      const res = await fetch("/api/carousel/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: payload.channel,
          caption: payload.caption,
          slideImages: payload.slideImages,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao publicar");

      await updateApprovalQueueStatus(accessToken, item.id, "executed");
      if (organizationId) await load(accessToken, organizationId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado");
    } finally {
      setProcessingId(null);
    }
  }

  async function handleReject(item: ApprovalQueueItem) {
    if (!accessToken) return;
    setProcessingId(item.id);
    setError(null);

    try {
      await updateApprovalQueueStatus(accessToken, item.id, "rejected");
      if (organizationId) await load(accessToken, organizationId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado");
    } finally {
      setProcessingId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <Loader2 className="h-6 w-6 animate-spin text-muted" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="border-b border-border">
        <div className="mx-auto max-w-4xl px-6 py-5">
          <h1 className="text-2xl font-semibold text-white">Aprovações</h1>
          <p className="text-sm text-muted">
            Itens que o Governance Engine segurou por política — sua aprovação libera a execução.
          </p>
        </div>
        <div className="mx-auto max-w-4xl px-6 pb-4">
          <AppSwitcher current="content-studio" />
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-4 px-6 py-8">
        {error && <p className="text-sm text-red-400">⚠️ {error}</p>}

        {items.length === 0 && (
          <div className="rounded-xl border border-border bg-surface p-8 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-green-500" />
            <p className="mt-3 text-sm text-white/80">Nenhuma aprovação pendente no momento.</p>
          </div>
        )}

        {items.map((item) => {
          const payload = item.payload as unknown as CarouselPayload;
          return (
            <div key={item.id} className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
              <div className="flex items-center gap-2 text-xs text-amber-400">
                <Clock className="h-3.5 w-3.5" />
                <span>Pendente desde {new Date(item.created_at).toLocaleString("pt-BR")}</span>
              </div>

              <p className="mt-2 text-sm text-white/90">
                <span className="font-medium">Motivo:</span> {item.reason}
              </p>

              {payload.topic && (
                <p className="mt-1 text-sm text-white/70">
                  <span className="font-medium">Tema:</span> {payload.topic}
                </p>
              )}

              <p className="mt-1 text-sm text-white/70 capitalize">
                <span className="font-medium">Canal:</span> {payload.channel}
              </p>

              <div className="mt-3 flex gap-2 overflow-x-auto">
                {payload.slideImages?.map((img) => (
                  <img
                    key={img.slideNumber}
                    src={img.imageDataUri}
                    alt={`Slide ${img.slideNumber}`}
                    className="h-24 w-24 shrink-0 rounded-lg border border-border object-cover"
                  />
                ))}
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm text-white/80">{payload.caption}</p>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => handleApprove(item)}
                  disabled={processingId === item.id}
                  className="flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-600/90 disabled:opacity-60"
                >
                  {processingId === item.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Aprovar e publicar
                </button>
                <button
                  onClick={() => handleReject(item)}
                  disabled={processingId === item.id}
                  className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted hover:text-white disabled:opacity-60"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Rejeitar
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
