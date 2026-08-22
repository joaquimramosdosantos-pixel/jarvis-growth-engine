// packages/ai-core/generate-carousel.ts
//
// Gera um carrossel completo (Instagram/LinkedIn): Content Strategist
// define o arco narrativo dos slides, Copywriter escreve o texto de cada
// slide, e o Creative Agent define um estilo visual único (consistente em
// todos os slides) + uma nota visual específica por slide.
//
// Diferente de generate-content.ts (1 peça só), aqui a saída é uma LISTA
// de slides — a geração das imagens de cada slide usa generateImage() de
// image-generation.ts, chamada uma vez por slide pelo chamador (rota de
// API ou UI), não dentro deste módulo — mantém a mesma separação de
// responsabilidades do resto do ai-core (geração de texto vs. geração de
// imagem são etapas independentes).

import { runAgent } from "./run-agent";
import { ContentStrategistAgent } from "../../agents/content-strategist";
import { CopywriterAgent } from "../../agents/copywriter";
import { CreativeAgent } from "../../agents/creative-agent";

export type CarouselChannel = "instagram" | "linkedin" | "facebook";

export interface GenerateCarouselInput {
  channel: CarouselChannel;
  topic: string;
  numSlides?: number; // padrão 6, mínimo 3, máximo 10
  productContext?: string;
  targetAudience?: string;
}

export interface CarouselSlide {
  slideNumber: number;
  headline: string; // texto curto pra sobrepor na imagem (poucas palavras)
  subtext?: string; // texto de apoio opcional, mais longo
  visualNote: string; // o que deve aparecer nesse slide especificamente
}

export interface GeneratedCarousel {
  success: boolean;
  strategyBrief?: string;
  visualStyle?: string; // estilo visual único, aplicado a todos os slides
  slides?: CarouselSlide[];
  caption?: string; // legenda da publicação (fora dos slides)
  error?: string;
}

function clampSlideCount(n?: number): number {
  if (!n || Number.isNaN(n)) return 6;
  return Math.min(10, Math.max(3, Math.round(n)));
}

/** Extrai o primeiro bloco JSON válido de uma resposta de texto (a IA às vezes
 * envolve o JSON em texto explicativo ou blocos de código markdown). */
function extractJson<T>(text: string): T | null {
  const match = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]) as T;
  } catch {
    return null;
  }
}

export async function generateCarousel(
  input: GenerateCarouselInput
): Promise<GeneratedCarousel> {
  const numSlides = clampSlideCount(input.numSlides);

  // Etapa 1 — Estratégia: arco narrativo do carrossel
  const strategyTask = `Defina o arco narrativo de um carrossel de ${numSlides} slides para o
canal "${input.channel}" sobre o tema: "${input.topic}".

${input.productContext ? `Contexto do produto: ${input.productContext}` : ""}
${input.targetAudience ? `Público-alvo: ${input.targetAudience}` : ""}

Um bom carrossel tem: slide 1 = gancho forte (para parar o scroll),
slides do meio = desenvolvimento (problema, dados, passos, ou exemplos),
último slide = conclusão + call-to-action claro.

Responda em no máximo 4 frases: qual o gancho do slide 1, qual a estrutura
dos slides do meio, e qual o CTA do último slide.`;

  const strategyResult = await runAgent({
    agent: ContentStrategistAgent,
    taskDescription: strategyTask,
    maxTokens: 250,
  });

  if (!strategyResult.success || !strategyResult.output) {
    return { success: false, error: strategyResult.error || "Falha na etapa de estratégia" };
  }

  // Etapa 2 — Copywriter: texto de cada slide, em JSON estruturado
  const copyTask = `Com base neste arco narrativo:

"${strategyResult.output}"

Escreva o texto de cada um dos ${numSlides} slides de um carrossel para
"${input.channel}" sobre "${input.topic}", mais a legenda da publicação.

Responda SOMENTE com um JSON válido, neste formato exato, sem texto antes
ou depois:

{
  "slides": [
    { "slideNumber": 1, "headline": "texto curto e forte (até 8 palavras)", "subtext": "texto de apoio opcional, 1 frase" }
  ],
  "caption": "legenda completa da publicação, com contexto e 3-5 hashtags relevantes ao final"
}

O array "slides" deve ter exatamente ${numSlides} itens, numerados de 1 a
${numSlides}. O headline de cada slide precisa ser curto o suficiente para
funcionar como texto sobreposto numa imagem — nunca mais que 8-10 palavras.`;

  const copyResult = await runAgent({
    agent: CopywriterAgent,
    taskDescription: copyTask,
    maxTokens: 1200,
  });

  if (!copyResult.success || !copyResult.output) {
    return {
      success: false,
      strategyBrief: strategyResult.output,
      error: copyResult.error || "Falha na etapa de copywriting",
    };
  }

  const parsedCopy = extractJson<{
    slides: Array<{ slideNumber: number; headline: string; subtext?: string }>;
    caption: string;
  }>(copyResult.output);

  if (!parsedCopy || !Array.isArray(parsedCopy.slides) || parsedCopy.slides.length === 0) {
    return {
      success: false,
      strategyBrief: strategyResult.output,
      error: "Não foi possível interpretar os slides gerados pela IA (formato inesperado). Tente gerar novamente.",
    };
  }

  // Etapa 3 — Creative Agent: estilo visual único + nota por slide
  const visualTask = `Com base neste arco narrativo e nos textos de cada slide, defina:

1. Um estilo visual ÚNICO (máximo 50 palavras) que será aplicado a TODOS os
   slides do carrossel, para manter consistência visual — descreva paleta
   de cores, tipografia sugerida, e tom geral (ex: minimalista, vibrante,
   corporativo).
2. Para cada slide, uma nota visual curta (1 frase) do que deve aparecer
   especificamente naquele slide, além do texto.

Arco narrativo: "${strategyResult.output}"
Textos dos slides: ${JSON.stringify(parsedCopy.slides.map((s) => s.headline))}

Responda SOMENTE com um JSON válido, neste formato exato:

{
  "visualStyle": "descrição do estilo visual único, até 50 palavras",
  "slideNotes": ["nota do slide 1", "nota do slide 2", "..."]
}

O array "slideNotes" deve ter exatamente ${parsedCopy.slides.length} itens, na mesma ordem dos slides.`;

  const visualResult = await runAgent({
    agent: CreativeAgent,
    taskDescription: visualTask,
    maxTokens: 500,
  });

  let visualStyle = "Estilo visual não gerado — usando estilo padrão neutro.";
  let slideNotes: string[] = parsedCopy.slides.map(() => "");

  if (visualResult.success && visualResult.output) {
    const parsedVisual = extractJson<{ visualStyle: string; slideNotes: string[] }>(
      visualResult.output
    );
    if (parsedVisual) {
      visualStyle = parsedVisual.visualStyle || visualStyle;
      if (Array.isArray(parsedVisual.slideNotes) && parsedVisual.slideNotes.length === parsedCopy.slides.length) {
        slideNotes = parsedVisual.slideNotes;
      }
    }
  }

  const slides: CarouselSlide[] = parsedCopy.slides.map((s, i) => ({
    slideNumber: s.slideNumber || i + 1,
    headline: s.headline,
    subtext: s.subtext,
    visualNote: slideNotes[i] || "",
  }));

  return {
    success: true,
    strategyBrief: strategyResult.output,
    visualStyle,
    slides,
    caption: parsedCopy.caption,
  };
}
