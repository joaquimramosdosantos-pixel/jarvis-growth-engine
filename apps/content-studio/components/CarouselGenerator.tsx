// components/CarouselGenerator.tsx
"use client";

import { useEffect, useState } from "react";
import { Sparkles, Loader2, Image as ImageIcon, Copy, Check, CheckCircle2, Clock } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { getMyProfile } from "@jarvis/platform-data-client";

const CAROUSEL_CHANNELS = [
  { value: "instagram", label: "Instagram" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "facebook", label: "Facebook" },
];

// Publicação automática real (Meta Graph API) só existe para estes 2 —
// LinkedIn não tem essa integração implementada ainda.
const AUTO_PUBLISH_CHANNELS = ["instagram", "facebook"];

interface CarouselSlide {
  slideNumber: number;
  headline: string;
  subtext?: string;
  visualNote: string;
}

interface CarouselResult {
  strategyBrief?: string;
  visualStyle?: string;
  slides?: CarouselSlide[];
  caption?: string;
}

interface PublishState {
  published: boolean;
  held: boolean;
  denied?: boolean;
  externalId?: string;
  imagesPublished?: number;
  reason?: string;
  error?: string;
}

export default function CarouselGenerator() {
  const [channel, setChannel] = useState("instagram");
  const [topic, setTopic] = useState("");
  const [numSlides, setNumSlides] = useState(6);
  const [productContext, setProductContext] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [organizationId, setOrganizationId] = useState<string | null>(null);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CarouselResult | null>(null);
  const [copied, setCopied] = useState(false);

  const [imageProvider, setImageProvider] = useState<"openai" | "gemini">("openai");
  const [slideImages, setSlideImages] = useState<Record<number, string>>({});
  const [generatingSlide, setGeneratingSlide] = useState<number | null>(null);
  const [slideErrors, setSlideErrors] = useState<Record<number, string>>({});

  const [publishing, setPublishing] = useState(false);
  const [publishStage, setPublishStage] = useState<string | null>(null);
  const [publishResult, setPublishResult] = useState<PublishState | null>(null);

  // Organização ativa do usuário — necessária pra consultar a política
  // de automação configurada no jarvis-core. Sem isso, o Governance
  // Engine não sabe de quem é a regra a aplicar.
  useEffect(() => {
    async function loadOrg() {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;
      try {
        const { profile } = await getMyProfile(token);
        setOrganizationId(profile.active_organization_id);
      } catch {
        // segue sem organização — a rota de publicação vai avisar que
        // não é possível decidir sem ela
      }
    }
    loadOrg();
  }, []);

  async function handleGenerate() {
    setGenerating(true);
    setError(null);
    setResult(null);
    setSlideImages({});
    setSlideErrors({});
    setPublishResult(null);

    try {
      const res = await fetch("/api/carousel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, topic, numSlides, productContext, targetAudience }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao gerar carrossel");

      setResult(data);

      // Não existe checkbox de "automatizar" — o sistema sempre gera as
      // imagens e consulta a política de automação da organização. Quem
      // decide se publica sozinho ou segura para aprovação é o
      // Governance Engine (jarvis-core), não uma escolha manual aqui.
      if (AUTO_PUBLISH_CHANNELS.includes(channel) && data.slides?.length) {
        await handleGenerateAllImagesAndDecide(data as CarouselResult);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado");
    } finally {
      setGenerating(false);
    }
  }

  async function generateSlideImage(
    slide: CarouselSlide,
    visualStyle: string
  ): Promise<string | null> {
    const prompt = `${visualStyle}. ${slide.visualNote}. Incluir o texto "${slide.headline}" na imagem, de forma legível e bem posicionada.`;

    try {
      const res = await fetch("/api/content/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, provider: imageProvider }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao gerar imagem");
      return data.imageDataUri as string;
    } catch (err) {
      setSlideErrors((prev) => ({
        ...prev,
        [slide.slideNumber]: err instanceof Error ? err.message : "Erro inesperado",
      }));
      return null;
    }
  }

  async function handleGenerateSlideImage(slide: CarouselSlide) {
    if (!result?.visualStyle) return;
    setGeneratingSlide(slide.slideNumber);
    setSlideErrors((prev) => ({ ...prev, [slide.slideNumber]: "" }));

    const imageDataUri = await generateSlideImage(slide, result.visualStyle);
    if (imageDataUri) {
      setSlideImages((prev) => ({ ...prev, [slide.slideNumber]: imageDataUri }));
    }
    setGeneratingSlide(null);
  }

  async function handleGenerateAllImages() {
    if (!result?.slides || !result.visualStyle) return;
    for (const slide of result.slides) {
      // sequencial (não paralelo) — evita estourar rate limit do provedor de imagem
      await handleGenerateSlideImage(slide);
    }
  }

  /** Sempre roda depois de gerar o carrossel: gera cada imagem (sem
   * depender de cliques), acumulando localmente, e então consulta o
   * Governance Engine — nunca decide sozinho se publica. */
  async function handleGenerateAllImagesAndDecide(carousel: CarouselResult) {
    if (!carousel.slides || !carousel.visualStyle || !carousel.caption) return;

    const generated: { slideNumber: number; imageDataUri: string }[] = [];

    for (const slide of carousel.slides) {
      setGeneratingSlide(slide.slideNumber);
      const imageDataUri = await generateSlideImage(slide, carousel.visualStyle);
      setGeneratingSlide(null);

      if (imageDataUri) {
        setSlideImages((prev) => ({ ...prev, [slide.slideNumber]: imageDataUri }));
        generated.push({ slideNumber: slide.slideNumber, imageDataUri });
      }
    }

    if (generated.length < 2) {
      setPublishResult({
        published: false,
        held: false,
        error: "Não foi possível gerar imagens suficientes (mínimo 2) para avaliar a publicação.",
      });
      return;
    }

    if (!organizationId) {
      setPublishResult({
        published: false,
        held: false,
        error: "Não foi possível identificar sua organização — a política de automação não pode ser consultada.",
      });
      return;
    }

    setPublishing(true);
    setPublishResult(null);
    setPublishStage("Consultando política de automação...");

    try {
      const res = await fetch("/api/carousel/request-publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId,
          channel,
          caption: carousel.caption,
          slideImages: generated,
          topic,
        }),
      });
      const data = await res.json();

      if (!res.ok && !data.held) {
        setPublishResult({ published: false, held: false, error: data.error || data.reason || "Erro ao processar publicação" });
      } else {
        setPublishResult(data);
      }
    } catch (err) {
      setPublishResult({
        published: false,
        held: false,
        error: err instanceof Error ? err.message : "Erro inesperado",
      });
    } finally {
      setPublishing(false);
      setPublishStage(null);
    }
  }

  function handleCopyCaption() {
    if (!result?.caption) return;
    navigator.clipboard.writeText(result.caption);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-white/80">Canal</label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white outline-none focus:border-primary"
            >
              {CAROUSEL_CHANNELS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm text-white/80">Número de slides</label>
            <input
              type="number"
              min={3}
              max={10}
              value={numSlides}
              onChange={(e) => setNumSlides(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-white outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="text-sm text-white/80">Tema do carrossel *</label>
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Ex: 5 sinais de que sua empresa precisa automatizar o atendimento"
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

        {AUTO_PUBLISH_CHANNELS.includes(channel) ? (
          <p className="text-xs text-muted">
            Depois de gerado, o sistema consulta a política de automação da sua organização (configurada no Jarvis Core) para decidir sozinho se publica direto ou se aguarda sua aprovação.
          </p>
        ) : (
          <p className="text-xs text-muted">
            Publicação automática ainda não está disponível para LinkedIn — só Instagram e Facebook. O texto e a legenda são gerados normalmente.
          </p>
        )}

        <button
          onClick={handleGenerate}
          disabled={generating || publishing || !topic}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
        >
          {generating || publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {generating
            ? "Gerando carrossel com IA..."
            : publishing
            ? publishStage || "Processando..."
            : "Gerar carrossel"}
        </button>

        {error && <p className="text-sm text-red-400">⚠️ {error}</p>}

        {publishResult && (
          <div
            className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
              publishResult.published
                ? "border-green-500/30 bg-green-500/10 text-green-400"
                : publishResult.held
                ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                : "border-red-500/30 bg-red-500/10 text-red-400"
            }`}
          >
            {publishResult.published ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : publishResult.held ? (
              <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <span className="mt-0.5">⚠️</span>
            )}
            <span>
              {publishResult.published
                ? `Publicado automaticamente! ${publishResult.imagesPublished} imagens no carrossel. ID: ${publishResult.externalId}`
                : publishResult.held
                ? `Aguardando sua aprovação — ${publishResult.reason} Veja em "Aprovações".`
                : publishResult.denied
                ? `Publicação bloqueada pela política: ${publishResult.reason}`
                : publishResult.error}
            </span>
          </div>
        )}
      </div>

      {result?.strategyBrief && (
        <div className="rounded-xl border border-accent/30 bg-accent/5 p-5">
          <p className="text-xs font-medium uppercase text-accent">Arco narrativo (Content Strategist)</p>
          <p className="mt-2 text-sm text-white/80">{result.strategyBrief}</p>
          {result.visualStyle && (
            <>
              <p className="mt-3 text-xs font-medium uppercase text-accent">
                Estilo visual (Creative Agent)
              </p>
              <p className="mt-1 text-sm text-white/80">{result.visualStyle}</p>
            </>
          )}
        </div>
      )}

      {result?.slides && result.slides.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={imageProvider}
              onChange={(e) => setImageProvider(e.target.value as "openai" | "gemini")}
              className="rounded-lg border border-border bg-bg px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="openai">OpenAI (gpt-image-2)</option>
              <option value="gemini">Gemini (Imagen)</option>
            </select>
            <button
              onClick={handleGenerateAllImages}
              disabled={generatingSlide !== null}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Gerar todas as imagens
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {result.slides.map((slide) => (
              <div key={slide.slideNumber} className="rounded-xl border border-border bg-surface p-4">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-bg px-2 py-0.5 text-xs text-muted">
                    Slide {slide.slideNumber}
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium text-white">{slide.headline}</p>
                {slide.subtext && <p className="mt-1 text-xs text-white/70">{slide.subtext}</p>}
                <p className="mt-2 text-xs text-accent/80">🎨 {slide.visualNote}</p>

                <button
                  onClick={() => handleGenerateSlideImage(slide)}
                  disabled={generatingSlide === slide.slideNumber}
                  className="mt-3 flex items-center gap-1.5 rounded-lg border border-accent text-accent px-3 py-1.5 text-xs font-medium hover:bg-accent/10 disabled:opacity-60"
                >
                  {generatingSlide === slide.slideNumber ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5" />
                  )}
                  {slideImages[slide.slideNumber] ? "Regerar imagem" : "Gerar imagem"}
                </button>

                {slideErrors[slide.slideNumber] && (
                  <p className="mt-2 text-xs text-red-400">⚠️ {slideErrors[slide.slideNumber]}</p>
                )}

                {slideImages[slide.slideNumber] && (
                  <img
                    src={slideImages[slide.slideNumber]}
                    alt={`Slide ${slide.slideNumber}`}
                    className="mt-3 w-full rounded-lg border border-border"
                  />
                )}
              </div>
            ))}
          </div>

          {result.caption && (
            <div className="rounded-xl border border-green-500/30 bg-green-500/5 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-green-400">Legenda da publicação</p>
                <button
                  onClick={handleCopyCaption}
                  className="flex items-center gap-1 text-xs text-muted hover:text-white"
                >
                  {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copied ? "Copiado!" : "Copiar"}
                </button>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-white/90">{result.caption}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
