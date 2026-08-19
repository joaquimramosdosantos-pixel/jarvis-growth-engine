// app/onboarding/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

export default function OnboardingPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const [form, setForm] = useState({
    name: "",
    productName: "",
    productDescription: "",
    targetAudience: "",
    targetAudienceDescription: "",
    mainOffer: "",
    monthlyBudget: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function checkAuth() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        router.push("/login");
        return;
      }
      setUserId(data.user.id);
      setChecking(false);
    }
    checkAuth();
  }, [router]);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          name: form.name,
          productName: form.productName,
          productDescription: form.productDescription,
          targetAudience: form.targetAudience,
          targetAudienceDescription: form.targetAudienceDescription,
          mainOffer: form.mainOffer,
          monthlyBudget: form.monthlyBudget ? Number(form.monthlyBudget) : 0,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao salvar empresa");

      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado");
    } finally {
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <Loader2 className="h-6 w-6 animate-spin text-muted" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-semibold text-white">
          Vamos configurar sua empresa
        </h1>
        <p className="mt-1 text-sm text-muted">
          Esses dados alimentam os agentes de marketing e vendas (estratégia,
          conteúdo e qualificação de leads).
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label className="text-sm text-white/80">Nome da empresa *</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">Nome do produto</label>
            <input
              name="productName"
              value={form.productName}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">Descrição do produto</label>
            <textarea
              name="productDescription"
              value={form.productDescription}
              onChange={handleChange}
              rows={3}
              placeholder="O que o produto faz e qual problema resolve"
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">Público-alvo (resumo)</label>
            <input
              name="targetAudience"
              value={form.targetAudience}
              onChange={handleChange}
              placeholder="Ex: pequenas empresas de serviços"
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">Público-alvo (detalhado)</label>
            <textarea
              name="targetAudienceDescription"
              value={form.targetAudienceDescription}
              onChange={handleChange}
              rows={2}
              placeholder="Cargo, dores, comportamento de compra..."
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">Oferta principal</label>
            <input
              name="mainOffer"
              value={form.mainOffer}
              onChange={handleChange}
              placeholder="Ex: plano Growth com 14 dias grátis"
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">Orçamento mensal (R$)</label>
            <input
              type="number"
              name="monthlyBudget"
              value={form.monthlyBudget}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          {error && <p className="text-sm text-red-400">⚠️ {error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? "Salvando..." : "Concluir configuração"}
          </button>
        </form>
      </div>
    </div>
  );
}
