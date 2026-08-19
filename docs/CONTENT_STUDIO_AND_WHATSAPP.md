# 🎨 Content Studio & 📱 Canal WhatsApp

## Content Studio (`apps/content-studio`, porta 3003)

Gera conteúdo em 2 etapas com agentes reais:

```
Content Strategist (define ângulo/gancho/objetivo)
        ↓
Copywriter (escreve o texto final pronto para publicar)
```

### Como usar

1. Escolher canal (Instagram, Facebook, Email, Blog, WhatsApp) e formato (Post, Story, Vídeo, Anúncio, Email)
2. Descrever o tema
3. (Opcional) contexto do produto e público-alvo
4. Clicar em "Gerar conteúdo"

A tela mostra o **briefing estratégico** (Content Strategist) e o **texto final** (Copywriter), com botão de copiar.

### API

- **`POST /api/content`** — gera o conteúdo. Se `campaignId` for enviado, salva automaticamente em `content_calendar`
- **`GET /api/content?campaignId=...`** — lista o conteúdo já gerado para uma campanha

### packages/ai-core

- **`generate-content.ts`** — `generateContent()` orquestra Content Strategist → Copywriter

---

## Canal WhatsApp (`apps/growth-dashboard/app/api/whatsapp/webhook`)

Webhook do **WhatsApp Cloud API** (Meta) que:

```
Mensagem recebida no WhatsApp
        ↓
GET  — verificação do webhook (obrigatória ao cadastrar a URL na Meta)
POST — processa a mensagem:
  1. Busca lead existente pelo telefone (ou cria um novo, source="whatsapp")
  2. Registra a mensagem em lead_interactions
  3. Se for a primeira mensagem: qualifica automaticamente (Lead Qualifier Agent)
  4. Envia resposta automática de confirmação
```

### Configurar no painel da Meta

1. URL do webhook: `https://seu-dominio.com/api/whatsapp/webhook`
2. Verify Token: o mesmo valor de `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
3. Campo a assinar: `messages`

### packages/ai-core

- **`whatsapp-client.ts`**:
  - `sendWhatsAppMessage()` — envia mensagem de texto via Cloud API
  - `parseIncomingWhatsAppMessage()` — extrai telefone/texto/nome do payload do webhook

### Variáveis necessárias

```
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_API_TOKEN=
WHATSAPP_WEBHOOK_VERIFY_TOKEN=
ANTHROPIC_API_KEY=          # para qualificação automática
SUPABASE_SERVICE_ROLE_KEY=
```

⚠️ Assim como os outros fluxos, qualificação e resposta automática são **best-effort** — o lead é salvo mesmo que a IA ou o envio da resposta falhem.

---

## Status do MVP (11 objetivos) após esta etapa

| # | Objetivo | Status |
|---|----------|--------|
| 1 | Cadastro de empresa, produto, público, oferta | ⏳ schema pronto, UI pendente |
| 2 | Criar campanha e calendário de conteúdo | ⏳ tabela pronta, UI de criação de campanha pendente |
| 3 | Gerar textos, imagens, vídeos, anúncios | ✅ textos via Content Studio (imagens/vídeos: pendente) |
| 4 | Publicar ou programar conteúdos | ⏳ salva no calendário, publicação automática pendente |
| 5 | Captar leads (formulário, WhatsApp, redes) | ✅ formulário + WhatsApp prontos |
| 6 | Registrar lead no CRM | ✅ |
| 7 | Qualificar automaticamente | ✅ |
| 8 | Atendimento comercial | ✅ Sales CRM (manual, assistido por IA na proposta) |
| 9 | Proposta + link de pagamento | ✅ |
| 10 | Follow-ups | ⏳ resposta inicial automática no WhatsApp; sequências agendadas pendente |
| 11 | Dashboard com CAC, conversão, ROI | ✅ métricas básicas (CAC/ROI completos pendem de dados de `payments`) |
