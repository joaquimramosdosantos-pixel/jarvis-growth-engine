// app/page.tsx
"use client";

import { useState } from "react";
import { Sparkles, Loader2, Copy, Check } from "lucide-react";
import AppSwitcher from "@/components/AppSwitcher";

const CHANNELS = [
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "email", label: "Email" },
  { value: "blog", label: "Blog" },
  { value: "whatsapp", label: "WhatsApp" },
];

const FORMATS = [
  { value: "post", label: "Post" },
  { value: "story", label: "Story" },
  { value: "video", label: "Roteiro de Vídeo" },
  { value: "ad", label: "Anúncio" },
  { value: "email", label: "Email" },
];

export default function ContentStudioPage() {
  const [channel, setChannel] = useState("instagram");
  const [format, setFormat] = useState("post");
  const [topic, setTopic] = useState("");
  const [productContext, setProductContext] = useState("");
  const [targetAudience, setTargetAudience] = useState("");

  const [generating, setGenerating] = useState(false);
  const [strategyBrief, setStrategyBrief] = useState<string | null>(null);
  const [finalText, setFinalText] = useState<string | null>(null);
  const [visualBrief, setVisualBrief] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleGenerate() {
    if (!topic.trim()) {
      setError("Informe o tema do conteúdo");
      return;
    }

    setGenerating(true);
    setError(null);
    setStrategyBrief(null);
    setFinalText(null);
    setVisualBrief(null);

    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, format, topic, productContext, targetAudience }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao gerar conteúdo");

      setStrategyBrief(data.strategyBrief);
      setFinalText(data.finalText);
      setVisualBrief(data.visualBrief || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado");
    } finally {
      setGenerating(false);
    }
  }

  function handleCopy() {
    if (!finalText) return;
    navigator.clipboard.writeText(finalText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="border-b border-border">
        <div className="mx-auto max-w-3xl px-6 py-5 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-white">Content Studio</h1>
            <p className="text-sm text-muted">
              Gere conteúdo com IA — Content Strategist define o ângulo, Copywriter escreve o texto final
            </p>
          </div>
        </div>
        <div className="mx-auto max-w-3xl px-6 pb-4">
          <AppSwitcher current="content-studio" />
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-6 px-6 py-8">
        <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-white/80">Canal</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white outline-none focus:border-primary"
              >
                {CHANNELS.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm text-white/80">Formato</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white outline-none focus:border-primary"
              >
                {FORMATS.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-sm text-white/80">Tema do conteúdo *</label>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ex: lançamento do plano Pro com qualificação automática de leads"
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">Contexto do produto (opcional)</label>
            <input
              value={productContext}
              onChange={(e) => setProductContext(e.target.value)}
              placeholder="Ex: SaaS de automação de marketing e vendas para pequenas empresas"
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">Público-alvo (opcional)</label>
            <input
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="Ex: donos de pequenas empresas de serviços"
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white outline-none focus:border-primary"
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {generating ? "Gerando com IA..." : "Gerar conteúdo"}
          </button>

          {error && <p className="text-sm text-red-400">⚠️ {error}</p>}
        </div>

        {strategyBrief && (
          <div className="rounded-xl border border-border bg-surface p-5">
            <p className="text-xs font-medium uppercase text-muted">
              Briefing estratégico (Content Strategist)
            </p>
            <p className="mt-2 text-sm text-white/80">{strategyBrief}</p>
          </div>
        )}

        {finalText && (
          <div className="rounded-xl border border-green-500/30 bg-green-500/5 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase text-green-400">
                Texto final (Copywriter)
              </p>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 text-xs text-muted hover:text-white"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? "Copiado!" : "Copiar"}
              </button>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-white/90">{finalText}</p>
          </div>
        )}

        {visualBrief && (
          <div className="rounded-xl border border-accent/30 bg-accent/5 p-5">
            <p className="text-xs font-medium uppercase text-accent">
              Briefing visual (Creative Agent)
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-white/80">{visualBrief}</p>
          </div>
        )}
      </div>
    </div>
  );
}
