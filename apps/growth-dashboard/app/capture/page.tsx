// app/capture/page.tsx
"use client";

import { useState } from "react";
import { CheckCircle, Loader2 } from "lucide-react";

export default function CapturePage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    role: "",
    message: "",
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle"
  );
  const [errorMsg, setErrorMsg] = useState("");

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, source: "form" }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Erro ao enviar formulário");
      }

      setStatus("success");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Erro inesperado");
    }
  }

  if (status === "success") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg px-6">
        <div className="max-w-md text-center">
          <CheckCircle className="mx-auto mb-4 h-12 w-12 text-green-400" />
          <h1 className="text-xl font-semibold text-white">
            Recebemos seus dados!
          </h1>
          <p className="mt-2 text-sm text-muted">
            Nossa equipe vai analisar sua solicitação e entrar em contato em breve.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-6 py-12">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-semibold text-white">Fale com a gente</h1>
        <p className="mt-1 text-sm text-muted">
          Preencha o formulário e entraremos em contato o quanto antes.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm text-white/80">Nome</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">WhatsApp / Telefone</label>
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">Empresa</label>
            <input
              name="company"
              value={form.company}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">Cargo</label>
            <input
              name="role"
              value={form.role}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm text-white/80">Como podemos ajudar?</label>
            <textarea
              name="message"
              value={form.message}
              onChange={handleChange}
              rows={3}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-white outline-none focus:border-primary"
            />
          </div>

          {status === "error" && (
            <p className="text-sm text-red-400">⚠️ {errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={status === "loading"}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {status === "loading" && <Loader2 className="h-4 w-4 animate-spin" />}
            {status === "loading" ? "Enviando..." : "Enviar"}
          </button>
        </form>
      </div>
    </div>
  );
}
