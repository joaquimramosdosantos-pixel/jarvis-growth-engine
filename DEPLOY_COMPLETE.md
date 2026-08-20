# 🚀 Deploy Completo — Jarvis Growth Engine

Guia definitivo para colocar os 4 apps no ar, conectados entre si, com Supabase
e n8n configurados.

---

## Visão geral do que vai ser publicado

```
┌─────────────────────┐   ┌─────────────────────┐
│  growth-dashboard    │   │     sales-crm         │
│  (porta 3001)        │←→│     (porta 3002)      │
└─────────────────────┘   └─────────────────────┘
           ↕                          ↕
┌─────────────────────┐   ┌─────────────────────┐
│  content-studio       │   │  campaign-manager     │
│  (porta 3003)         │←→│  (porta 3004)         │
└─────────────────────┘   └─────────────────────┘
           ↓                          ↓
      ┌─────────┐              ┌──────────┐
      │ Supabase │              │   n8n     │
      └─────────┘              └──────────┘
```

Os 4 apps são projetos **separados na Vercel** (cada um com sua URL), mas
compartilham o mesmo banco Supabase e se conectam via um menu de navegação
(componente `AppSwitcher`, já implementado em cada app).

---

## Passo 1 — Supabase (banco de dados)

### 1.1 Criar o projeto

1. [supabase.com](https://supabase.com) → **New Project**
2. Região: `sa-east-1` (Brasil) ou a mais próxima de você
3. Aguarde provisionar (~2 min)

### 1.2 Rodar o schema

No **SQL Editor**:
1. Cole todo o conteúdo de `supabase/schema.sql` → **Run**
2. Depois cole todo o conteúdo de `supabase/migrations/20250101000001_fix_null_company_rls.sql` → **Run**
3. Depois cole todo o conteúdo de `supabase/migrations/20250101000002_fix_null_company_rls_children.sql` → **Run**
   (corrige um bug de RLS onde leads capturados sem empresa vinculada ficavam invisíveis)

### 1.3 Copiar credenciais

**Project Settings → API**:
- `Project URL` → vira `NEXT_PUBLIC_SUPABASE_URL`
- `anon public key` → vira `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `service_role key` → vira `SUPABASE_SERVICE_ROLE_KEY` (nunca exponha no frontend)

**Authentication → Providers**: confirme que **Email** está habilitado.

---

## Passo 2 — GitHub

```bash
unzip jarvis-growth-engine.zip
cd jarvis-growth-engine
git remote add origin https://github.com/SEU-USUARIO/jarvis-growth-engine.git
git push -u origin main
```

(o `.git` já vem com todos os commits — só falta o `push`)

---

## Passo 3 — Deploy dos 4 apps na Vercel

Como é um monorepo, cada app vira um **projeto Vercel separado**, apontando
para uma subpasta do mesmo repositório.

### Repita isto 4 vezes (uma por app)

Para cada app (`growth-dashboard`, `sales-crm`, `content-studio`, `campaign-manager`):

1. [vercel.com/new](https://vercel.com/new) → **Import** o repositório `jarvis-growth-engine`
2. Em **Root Directory**, clique em **Edit** e selecione `apps/<nome-do-app>`
   (ex: `apps/growth-dashboard`)
3. **Framework Preset**: Next.js (detectado automaticamente)
4. Em **Project Name**, sugiro:
   - `jarvis-growth-dashboard`
   - `jarvis-sales-crm`
   - `jarvis-content-studio`
   - `jarvis-campaign-manager`
5. Adicione as **Environment Variables** (veja tabela abaixo)
6. **Deploy**

### Variáveis de ambiente por app

**Todos os 4 apps precisam de:**
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
```

**growth-dashboard**, além das acima:
```
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_API_TOKEN=
WHATSAPP_WEBHOOK_VERIFY_TOKEN=
CRON_SECRET=              (invente uma string aleatória)
N8N_WEBHOOK_URL=          (ver Passo 5)
N8N_API_KEY=
```

**sales-crm**, além das comuns:
```
STRIPE_SECRET_KEY=
N8N_WEBHOOK_URL=
N8N_API_KEY=
```

**campaign-manager**, além das comuns:
```
META_ACCESS_TOKEN=
META_BUSINESS_ACCOUNT_ID=
META_AD_ACCOUNT_ID=
```

**Todos os 4 apps também precisam saber a URL uns dos outros** (para o menu
de navegação `AppSwitcher` funcionar em produção):
```
NEXT_PUBLIC_DASHBOARD_URL=https://jarvis-growth-dashboard.vercel.app
NEXT_PUBLIC_SALES_CRM_URL=https://jarvis-sales-crm.vercel.app
NEXT_PUBLIC_CONTENT_STUDIO_URL=https://jarvis-content-studio.vercel.app
NEXT_PUBLIC_CAMPAIGN_MANAGER_URL=https://jarvis-campaign-manager.vercel.app
```

Ordem prática recomendada: faça o deploy dos 4 apps primeiro (mesmo sem essas
4 variáveis de navegação cruzada), pegue as URLs reais que a Vercel gerou,
depois volte em cada projeto → **Settings → Environment Variables** → adicione
essas 4 URLs → **Redeploy**.

---

## Passo 4 — Configurar o Cron de follow-ups

Já está pronto em `apps/growth-dashboard/vercel.json`:
```json
{ "crons": [{ "path": "/api/cron/follow-ups", "schedule": "0 13 * * *" }] }
```
A Vercel ativa isso automaticamente no deploy do `growth-dashboard`. Só
confirme que `CRON_SECRET` está definida (protege o endpoint).

Alternativa: usar o workflow `jarvis-daily-follow-ups.json` no n8n em vez
do Cron da Vercel — ver `docs/N8N_INTEGRATION.md`.

---

## Passo 5 — n8n (opcional, mas recomendado)

Siga `docs/N8N_INTEGRATION.md` na íntegra. Resumo:

1. Suba uma instância do n8n (self-hosted ou n8n.cloud)
2. Importe os 3 workflows de `automations/n8n/`
3. Copie a URL do webhook do workflow `jarvis-hot-lead-alert`
4. Cole em `N8N_WEBHOOK_URL` nos projetos **growth-dashboard** e **sales-crm** na Vercel
5. Ative os workflows no n8n

---

## Passo 6 — WhatsApp Cloud API (opcional)

1. No painel da Meta for Developers, configure o webhook:
   - URL: `https://SEU-GROWTH-DASHBOARD.vercel.app/api/whatsapp/webhook`
   - Verify Token: o mesmo valor de `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
   - Campo a assinar: `messages`
2. Copie `Phone Number ID` e o `Access Token` para as env vars correspondentes

---

## Passo 7 — Meta Ads (opcional, usado pelo Traffic Manager Agent)

1. Crie um **System User** no Business Manager com permissão de Ads
2. Gere um `Access Token` de longa duração
3. Copie o `Ad Account ID` (sem o prefixo `act_`)
4. Preencha `META_ACCESS_TOKEN`, `META_AD_ACCOUNT_ID`, `META_BUSINESS_ACCOUNT_ID`
   no projeto **campaign-manager**

---

## Passo 8 — Testar o fluxo ponta a ponta

1. Acesse `https://SEU-GROWTH-DASHBOARD.vercel.app/login` → crie uma conta
2. Complete o `/onboarding` (dados da empresa)
3. Acesse `/capture` (pode ser em aba anônima) → preencha um lead com boa
   intenção de compra
4. Volte no dashboard logado → o lead deve aparecer qualificado no pipeline
5. Se configurou o n8n: confira se chegou notificação no Slack/Email
6. Vá no **Sales CRM** → abra o lead → gere uma proposta
7. Vá no **Content Studio** → gere um conteúdo de teste
8. Vá no **Campaign Manager** → crie uma campanha com calendário automático

Se todos os 8 pontos funcionarem, o sistema está 100% operacional em produção.

---

## Checklist final

- [ ] Supabase: schema.sql + 20250101000001_fix_null_company_rls.sql + 20250101000002_fix_null_company_rls_children.sql executados
- [ ] GitHub: repositório criado e código enviado
- [ ] Vercel: 4 projetos deployados (um por app)
- [ ] Env vars: comuns + específicas de cada app + URLs cruzadas entre os 4 apps
- [ ] Cron de follow-ups ativo (CRON_SECRET definida)
- [ ] n8n: workflows importados e ativos (opcional)
- [ ] WhatsApp Cloud API configurado (opcional)
- [ ] Meta Ads configurado (opcional)
- [ ] Fluxo ponta a ponta testado

---

## Troubleshooting

### Erro de build: "Module not found: @jarvis/ai-core"
Confirme que o Root Directory no projeto Vercel está setado para
`apps/<nome-do-app>` (não a raiz do monorepo), e que next.config.js daquele
app tem `transpilePackages: ["@jarvis/ai-core"]` (já vem configurado).

### Leads não aparecem no dashboard
Confirme que rodou as migrations `20250101000001_fix_null_company_rls.sql` e
`20250101000002_fix_null_company_rls_children.sql` — sem elas,
leads capturados sem empresa vinculada ficam invisíveis por causa de RLS.

### AppSwitcher não navega para os outros apps
As env vars NEXT_PUBLIC_DASHBOARD_URL etc. só têm efeito em build time.
Depois de adicioná-las/alterá-las, é preciso fazer Redeploy (não basta
salvar a env var).

### n8n não recebe as notificações
Verifique se N8N_WEBHOOK_URL está preenchida nos projetos growth-dashboard
e sales-crm, e se o workflow correspondente está Active no n8n.
