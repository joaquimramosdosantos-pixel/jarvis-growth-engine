// app/leads/[id]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Sparkles, Loader2, Copy, Check } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { getLeadById, getLeadInteractions } from "@jarvis/platform-data-client";
import { Lead, LeadInteraction, Proposal } from "@/lib/types";

const PLANS = [
  { name: "PME", price: 297, period: "mensal" as const },
  { name: "Growth", price: 897, period: "mensal" as const },
  { name: "Enterprise", price: 2497, period: "mensal" as const },
];

export default function LeadDetailPage() {
  const params = useParams();
  const router = useRouter();
  const leadId = params.id as string;

  const [lead, setLead] = useState<Lead | null>(null);
  const [interactions, setInteractions] = useState<LeadInteraction[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedPlan, setSelectedPlan] = useState(PLANS[0]);
  const [leadNeed, setLeadNeed] = useState("");
  const [generating, setGenerating] = useState(false);
  const [proposalText, setProposalText] = useState<string | null>(null);
  const [paymentLink, setPaymentLink] = useState<string | null>(null);
  const [genError, setGenError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function load() {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        router.push("/login");
        return;
      }

      try {
        const leadData = await getLeadById(token, leadId);
        setLead(leadData);

        const { interactions: interactionData } = await getLeadInteractions(token, leadId);
        setInteractions(interactionData || []);
      } catch {
        setLead(null);
      } finally {
        setLoading(false);
      }
    }
    if (leadId) load();
  }, [leadId, router]);

  async function handleGenerateProposal() {
    setGenerating(true);
    setGenError(null);
    setProposalText(null);
    setPaymentLink(null);

    try {
      const res = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId,
          planName: selectedPlan.name,
          price: selectedPlan.price,
          billingPeriod: selectedPlan.period,
          leadNeed,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao gerar proposta");

      setProposalText(data.proposalText || "(texto não gerado — verifique ANTHROPIC_API_KEY)");
      setPaymentLink(data.proposal?.payment_link || null);
      if (data.proposalTextError) setGenError(`Aviso (texto): ${data.proposalTextError}`);
      if (data.paymentLinkError) setGenError((prev) => `${prev ? prev + " | " : ""}Aviso (pagamento): ${data.paymentLinkError}`);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : "Erro inesperado");
    } finally {
      setGenerating(false);
    }
  }

  function handleCopy() {
    if (!proposalText) return;
    const full = paymentLink ? `${proposalText}\n\n${paymentLink}` : proposalText;
    navigator.clipboard.writeText(full);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return <div className="min-h-screen bg-bg p-6 text-muted">Carregando...</div>;
  }

  if (!lead) {
    return (
      <div className="min-h-screen bg-bg p-6">
        <p className="text-muted">Lead não encontrado.</p>
        <Link href="/" className="text-primary text-sm">← Voltar ao pipeline</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="border-b border-border">
        <div className="mx-auto max-w-4xl px-6 py-5">
          <Link href="/" className="flex items-center gap-1 text-sm text-muted hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Voltar ao pipeline
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-white">
            {lead.name || lead.email || "Lead sem nome"}
          </h1>
          <p className="text-sm text-muted">
            {lead.email} {lead.phone && `· ${lead.phone}`} · Origem: {lead.source}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-8 px-6 py-8">
        {/* Info do lead */}
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg border border-border bg-surface p-4">
            <p className="text-xs text-muted">Score</p>
            <p className="text-xl font-semibold text-white">{lead.score}</p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-4">
            <p className="text-xs text-muted">Tier</p>
            <p className="text-xl font-semibold text-white capitalize">{lead.score_tier}</p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-4">
            <p className="text-xs text-muted">Estágio</p>
            <p className="text-xl font-semibold text-white capitalize">{lead.pipeline_stage}</p>
          </div>
        </div>

        {/* Gerador de proposta */}
        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
            <Sparkles className="h-5 w-5 text-accent" /> Gerar Proposta
          </h2>

          <div className="space-y-4">
            <div>
              <label className="text-sm text-white/80">Plano</label>
              <div className="mt-1 flex gap-2">
                {PLANS.map((plan) => (
                  <button
                    key={plan.name}
                    onClick={() => setSelectedPlan(plan)}
                    className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                      selectedPlan.name === plan.name
                        ? "border-primary bg-primary/10 text-white"
                        : "border-border text-muted hover:text-white"
                    }`}
                  >
                    {plan.name} — R$ {plan.price}/mês
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm text-white/80">
                Necessidade identificada (opcional, ajuda a IA a personalizar)
              </label>
              <textarea
                value={leadNeed}
                onChange={(e) => setLeadNeed(e.target.value)}
                rows={2}
                placeholder="Ex: precisa automatizar qualificação de leads do site"
                className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white outline-none focus:border-primary"
              />
            </div>

            <button
              onClick={handleGenerateProposal}
              disabled={generating}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {generating ? "Gerando com IA..." : "Gerar proposta + link de pagamento"}
            </button>

            {genError && (
              <p className="text-xs text-amber-400">⚠️ {genError}</p>
            )}

            {proposalText && (
              <div className="rounded-lg border border-green-500/30 bg-green-500/5 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-green-400">Proposta gerada</p>
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 text-xs text-muted hover:text-white"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied ? "Copiado!" : "Copiar tudo"}
                  </button>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-white/90">
                  {proposalText}
                </p>
                {paymentLink && (
                  <a
                    href={paymentLink}
                    target="_blank"
                    className="mt-3 block break-all text-sm text-accent underline"
                  >
                    {paymentLink}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Histórico de interações */}
        <div>
          <h2 className="mb-3 text-lg font-semibold text-white">Histórico</h2>
          <div className="space-y-2">
            {interactions.map((interaction) => (
              <div
                key={interaction.id}
                className="rounded-lg border border-border bg-surface p-3 text-sm"
              >
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>{interaction.agent || interaction.channel}</span>
                  <span>{new Date(interaction.created_at).toLocaleString("pt-BR")}</span>
                </div>
                <p className="mt-1 text-white/90">{interaction.message}</p>
              </div>
            ))}
            {interactions.length === 0 && (
              <p className="text-sm text-muted">Nenhuma interação registrada ainda.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
