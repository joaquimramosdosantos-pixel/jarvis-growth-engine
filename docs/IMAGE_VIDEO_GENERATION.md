# 🎨 Geração de Imagem e Vídeo (OpenAI + Gemini)

## O que foi adicionado

O Content Studio agora gera **imagem e vídeo reais**, não só o briefing
textual. Fluxo completo:

```
Content Strategist (ângulo) → Copywriter (texto) → Creative Agent (briefing visual)
    ↓                                                        ↓
[já existia]                                    Gerar imagem (OpenAI ou Gemini)
                                                          ↓
                                                 Gerar vídeo (Gemini Veo 3.1)
                                                 — opcionalmente anima a
                                                   imagem gerada acima
```

Os botões "Gerar imagem" e "Gerar vídeo" só aparecem para formatos visuais
(`story`, `video`, `ad`) — é onde o Creative Agent já gera um briefing.

---

## Geração de Imagem

**`packages/ai-core/image-generation.ts`** — `generateImage()`

Dois provedores, escolhidos no dropdown da UI:

| Provedor | Modelo | Notas |
|---|---|---|
| OpenAI | `gpt-image-2` | Modelo atual (ago/2026) — DALL-E foi descontinuado em maio/2026 |
| Gemini | `imagen-4.0-generate-001` | Via Gemini API |

Se nenhum provedor for especificado, tenta OpenAI primeiro (se a chave
existir) e cai para Gemini automaticamente.

### Variáveis necessárias

```
OPENAI_API_KEY=sk-...
GEMINI_API_KEY=...
```

Precisa de **pelo menos uma** das duas para a geração de imagem funcionar.

---

## Geração de Vídeo

**`packages/ai-core/video-generation.ts`** — `generateVideo()`

Usa exclusivamente **Gemini Veo 3.1** — a OpenAI não tem uma API pública de
geração de vídeo neste momento (ago/2026).

- Vídeos de 8 segundos, com áudio nativo gerado
- Suporta texto→vídeo e imagem→vídeo (anima a imagem que você já gerou)
- **Geração é assíncrona**: a função já faz o polling internamente (a cada
  10s, por até 3 minutos por padrão) — por isso o botão "Gerar vídeo" pode
  demorar bastante antes de responder
- A URL do vídeo retornada pelo Google **expira em ~2 dias** — se for usar
  em produção, baixe e re-hospede em algum storage seu (S3, Supabase
  Storage, etc.) antes de publicar

### Variável necessária

```
GEMINI_API_KEY=...
```

---

## Onde configurar

No `.env.local` do **content-studio**:

```
OPENAI_API_KEY=sk-...
GEMINI_API_KEY=...
```

Ambas são opcionais — sem elas, a geração de texto (Content Strategist +
Copywriter) continua funcionando normalmente, só os botões de
imagem/vídeo é que retornam erro claro (não travam a página).

---

## Onde conseguir as chaves

**OpenAI:** [platform.openai.com](https://platform.openai.com) → API Keys
(a mesma conta usada para `ANTHROPIC_API_KEY` não serve — são empresas
diferentes)

**Gemini:** [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
(conta Google, gratuita para começar; geração de imagem/vídeo tem cobrança
por uso a partir de um certo volume)

---

## Limitações desta implementação (MVP)

- **Sem fila/background job**: o vídeo é gerado de forma síncrona (a
  requisição HTTP fica esperando). Em produção real, isso deveria rodar em
  background (ex: com BullMQ, ou um webhook que avisa quando terminar) para
  não travar a UI nem esbarrar em timeout de funções serverless.
- **Vídeo não é salvo no calendário de conteúdo automaticamente** — hoje só
  aparece na tela do Content Studio. Se quiser guardar a URL do vídeo junto
  do item do calendário (Campaign Manager), isso ainda precisa ser
  implementado.
- **Carrossel (múltiplas imagens em sequência)** ainda não existe — hoje
  cada geração produz 1 imagem ou 1 vídeo por vez.
