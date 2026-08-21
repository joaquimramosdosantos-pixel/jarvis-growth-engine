// app/campaigns/[id]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Sparkles, Send, Loader2, CheckCircle } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { getCampaignById, getCampaignCalendar } from "@jarvis/platform-data-client";
import { Campaign, ContentCalendarItem } from "@/lib/types";

const STATUS_LABELS: Record<ContentCalendarItem["status"], string> = {
  planned: "Planejado",
  in_progress: "Texto gerado",
  scheduled: "Agendado (manual)",
  published: "Publicado",
  failed: "Falhou",
};

const STATUS_COLORS: Record<ContentCalendarItem["status"], string> = {
  planned: "bg-blue-500/20 text-blue-400",
  in_progress: "bg-amber-500/20 text-amber-400",
  scheduled: "bg-purple-500/20 text-purple-400",
  published: "bg-green-500/20 text-green-400",
  failed: "bg-red-500/20 text-red-400",
};

export default function CampaignDetailPage() {
  const params = useParams();
  const router = useRouter();
  const campaignId = params.id as string;

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [items, setItems] = useState<ContentCalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  async function loadData(token: string) {
    try {
      const campaignData = await getCampaignById(token, campaignId);
      setCampaign(campaignData);

      const { items: itemsData } = await getCampaignCalendar(token, campaignId);
      setItems(itemsData || []);
    } catch {
      setCampaign(null);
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
      if (campaignId) await loadData(token);
    }
    init();
  }, [campaignId, router]);

  async function handleGenerateText(itemId: string) {
    setActionLoading(itemId + "-generate");
    setError(null);
    try {
      const res = await fetch(`/api/content-calendar/${itemId}/generate`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (accessToken) await loadData(accessToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao gerar texto");
    } finally {
      setActionLoading(null);
    }
  }

  async function handlePublish(itemId: string) {
    setActionLoading(itemId + "-publish");
    setError(null);
    try {
      const res = await fetch(`/api/content-calendar/${itemId}/publish`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (accessToken) await loadData(accessToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao publicar");
    } finally {
      setActionLoading(null);
    }
  }

  if (loading) {
    return <div className="min-h-screen bg-bg p-6 text-muted">Carregando...</div>;
  }

  if (!campaign) {
    return (
      <div className="min-h-screen bg-bg p-6">
        <p className="text-muted">Campanha não encontrada.</p>
        <Link href="/" className="text-sm text-primary">← Voltar</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="border-b border-border">
        <div className="mx-auto max-w-4xl px-6 py-5">
          <Link href="/" className="flex items-center gap-1 text-sm text-muted hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Voltar às campanhas
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-white">{campaign.name}</h1>
          <p className="text-sm text-muted">{campaign.objective}</p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-6 py-8 space-y-4">
        {error && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-400">
            ⚠️ {error}
          </div>
        )}

        <h2 className="text-lg font-semibold text-white">Calendário de Conteúdo</h2>

        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted">
                    {new Date(item.scheduled_date).toLocaleDateString("pt-BR")}
                  </span>
                  <span className="rounded bg-bg px-2 py-0.5 text-xs capitalize text-white/80">
                    {item.channel}
                  </span>
                  <span className="rounded bg-bg px-2 py-0.5 text-xs capitalize text-white/80">
                    {item.content_type}
                  </span>
                </div>
                <span className={`rounded px-2 py-0.5 text-xs ${STATUS_COLORS[item.status]}`}>
                  {STATUS_LABELS[item.status]}
                </span>
              </div>

              <p className="mt-2 text-sm text-white/90">{item.content_brief}</p>

              {item.generated_content?.text && (
                <p className="mt-2 whitespace-pre-wrap rounded-lg bg-bg p-3 text-sm text-white/80">
                  {item.generated_content.text}
                </p>
              )}

              {item.generated_content?.visualBrief && (
                <p className="mt-2 whitespace-pre-wrap rounded-lg border border-accent/20 bg-accent/5 p-3 text-xs text-accent/90">
                  🎨 {item.generated_content.visualBrief}
                </p>
              )}

              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => handleGenerateText(item.id)}
                  disabled={actionLoading === item.id + "-generate"}
                  className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs text-white hover:border-primary disabled:opacity-60"
                >
                  {actionLoading === item.id + "-generate" ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  {item.generated_content?.text ? "Regerar texto" : "Gerar texto"}
                </button>

                <button
                  onClick={() => handlePublish(item.id)}
                  disabled={
                    !item.generated_content?.text ||
                    item.status === "published" ||
                    actionLoading === item.id + "-publish"
                  }
                  className="flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs text-white hover:bg-primary/90 disabled:opacity-40"
                >
                  {actionLoading === item.id + "-publish" ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : item.status === "published" ? (
                    <CheckCircle className="h-3 w-3" />
                  ) : (
                    <Send className="h-3 w-3" />
                  )}
                  {item.status === "published" ? "Publicado" : "Publicar"}
                </button>
              </div>
            </div>
          ))}

          {items.length === 0 && (
            <p className="text-sm text-muted">
              Nenhum item no calendário ainda. Isso acontece se a campanha foi criada
              sem gerar o calendário inicial.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
