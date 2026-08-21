// app/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Loader2, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { getMyProfile, getCampaigns } from "@jarvis/platform-data-client";
import { Campaign } from "@/lib/types";
import AppSwitcher from "@/components/AppSwitcher";

const CHANNEL_OPTIONS = ["instagram", "facebook", "email", "blog", "whatsapp"];
const CORE_URL = process.env.NEXT_PUBLIC_CORE_URL || "http://localhost:3000";

export default function CampaignManagerPage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [objective, setObjective] = useState("");
  const [channels, setChannels] = useState<string[]>(["instagram"]);
  const [budget, setBudget] = useState("");
  const [generateCalendar, setGenerateCalendar] = useState(true);
  const [generateAds, setGenerateAds] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adsResult, setAdsResult] = useState<string | null>(null);

  async function loadCampaigns(token: string, orgId: string | null) {
    const { campaigns: data } = await getCampaigns(token, orgId);
    setCampaigns(data || []);
    setLoading(false);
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
        await loadCampaigns(token, profile.active_organization_id);
      } catch {
        setLoading(false);
      }
    }
    init();
  }, [router]);

  function toggleChannel(channel: string) {
    setChannels((prev) =>
      prev.includes(channel) ? prev.filter((c) => c !== channel) : [...prev, channel]
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);

    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId,
          name,
          objective,
          channels,
          budget: budget ? Number(budget) : 0,
          generateInitialCalendar: generateCalendar,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao criar campanha");

      if (generateAds && budget) {
        try {
          const adsRes = await fetch("/api/ads/create", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              campaignId: data.campaign.id,
              campaignName: name,
              objective: objective || "gerar leads qualificados",
              monthlyBudget: Number(budget),
            }),
          });
          const adsData = await adsRes.json();
          if (adsRes.ok) {
            setAdsResult(
              adsData.metaCampaignId
                ? `Campanha de anúncios criada na Meta (pausada, revise antes de ativar): orçamento diário sugerido R$ ${adsData.dailyBudget}. ${adsData.reasoning}`
                : `Plano de anúncios gerado (não foi possível criar na Meta automaticamente: ${adsData.creationError}). Orçamento diário sugerido: R$ ${adsData.dailyBudget}. ${adsData.reasoning}`
            );
          }
        } catch {
          // Ads é um passo opcional/best-effort — não bloqueia a criação da campanha
        }
      }

      setShowForm(false);
      setName("");
      setObjective("");
      setBudget("");
      if (accessToken) await loadCampaigns(accessToken, organizationId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="border-b border-border">
        <div className="mx-auto max-w-4xl px-6 py-5 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-white">Campaign Manager</h1>
            <p className="text-sm text-muted">Campanhas e calendário de conteúdo</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" /> Nova campanha
          </button>
        </div>
        <div className="mx-auto max-w-4xl px-6 pb-4">
          <AppSwitcher current="campaign-manager" />
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-6 py-8 space-y-6">
        {showForm && (
          <form
            onSubmit={handleCreate}
            className="rounded-xl border border-border bg-surface p-5 space-y-4"
          >
            <div>
              <label className="text-sm text-white/80">Nome da campanha *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="text-sm text-white/80">Objetivo</label>
              <input
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="Ex: gerar 50 leads qualificados no mês"
                className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="text-sm text-white/80">Canais *</label>
              <div className="mt-1 flex flex-wrap gap-2">
                {CHANNEL_OPTIONS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => toggleChannel(c)}
                    className={`rounded-lg border px-3 py-1.5 text-sm capitalize transition-colors ${
                      channels.includes(c)
                        ? "border-primary bg-primary/10 text-white"
                        : "border-border text-muted hover:text-white"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm text-white/80">Orçamento (R$)</label>
              <input
                type="number"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white outline-none focus:border-primary"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-white/80">
              <input
                type="checkbox"
                checked={generateCalendar}
                onChange={(e) => setGenerateCalendar(e.target.checked)}
              />
              <Sparkles className="h-4 w-4 text-accent" />
              Gerar calendário inicial de conteúdo com IA (7 dias)
            </label>

            <label className="flex items-center gap-2 text-sm text-white/80">
              <input
                type="checkbox"
                checked={generateAds}
                onChange={(e) => setGenerateAds(e.target.checked)}
                disabled={!budget}
              />
              <Sparkles className="h-4 w-4 text-accent" />
              Criar campanha de anúncios na Meta com IA (Traffic Manager Agent, requer orçamento)
            </label>

            {adsResult && (
              <p className="rounded-lg border border-accent/30 bg-accent/5 p-3 text-xs text-accent/90">
                🎯 {adsResult}
              </p>
            )}

            {error && <p className="text-sm text-red-400">⚠️ {error}</p>}

            <button
              type="submit"
              disabled={creating || !channels.length}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {creating && <Loader2 className="h-4 w-4 animate-spin" />}
              {creating ? "Criando..." : "Criar campanha"}
            </button>
          </form>
        )}

        {loading ? (
          <p className="text-sm text-muted">Carregando campanhas...</p>
        ) : (
          <div className="space-y-2">
            {campaigns.map((c) => (
              <Link
                key={c.id}
                href={`/campaigns/${c.id}`}
                className="block rounded-lg border border-border bg-surface p-4 hover:border-primary transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-white">{c.name}</p>
                    <p className="text-xs text-muted">{c.objective}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted capitalize">{c.status}</span>
                    <span className="rounded bg-bg px-2 py-0.5 text-xs text-muted">
                      {c.channels?.join(", ")}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
            {campaigns.length === 0 && (
              <p className="text-sm text-muted">
                Nenhuma campanha ainda. Clique em "Nova campanha" para começar.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
