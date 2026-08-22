# 🚀 Jarvis Growth Engine

**Sistema Completo de Marketing, Vendas e Retenção com IA para SaaS**

Executa todo o ciclo de crescimento: **atração → captação → qualificação → proposta → venda → follow-up → retenção**.

> ⚠️ **CPU sem suporte a AVX (ex: Intel Core 2 Duo, anterior a ~2011)**:
> os 4 apps já vêm configurados com `.babelrc` + `swcMinify: false` para
> evitar o compilador SWC (binário nativo que exige AVX e trava com o
> erro Windows `3221226505` / `STATUS_STACK_BUFFER_OVERRUN` em CPUs sem
> esse recurso). Se você reinstalar do zero (`Remove-Item` + novo
> `npm install`), essa configuração já vem pronta — não precisa refazer.

> ⚠️ **Integrado ao `jarvis-core`** desde [data desta migração]: este
> repositório não tem mais banco de dados/identidade próprios
> (`companies`/`profiles` foram removidos). Roda no mesmo projeto Supabase
> do `jarvis-core`, usando `organizations`/`memberships` de lá. Ver
> `supabase/migrations/README.md` para a ordem correta de setup, e
> `docs/INTEGRATION_NOTES.md` (no repositório `jarvis-core`) para o
> racional completo dessa decisão.
>
> Login e cadastro continuam existindo aqui (`/login`), mas **criar uma
> organização não** — isso agora só acontece no app `jarvis-core`
> (`NEXT_PUBLIC_CORE_URL`). Se o usuário logar aqui sem organização ativa,
> é redirecionado automaticamente para lá.

---

## 🏗️ Estrutura

```
jarvis-growth-engine/
├── apps/
│   ├── growth-dashboard/    # Painel de marketing, vendas e métricas (Next.js — funcional)
│   ├── content-studio/      # Criação de posts, imagens e vídeos
│   ├── sales-crm/           # Leads, pipeline, propostas e clientes
│   └── campaign-manager/    # Campanhas orgânicas e pagas
│
├── agents/                  # 12 agentes IA especializados
├── automations/             # n8n, whatsapp, email, social-publishing, crm
├── integrations/            # meta-ads, google-ads, tiktok-ads, whatsapp-cloud-api, etc
├── packages/                # ai-core, database, permissions, prompts, templates, shared-ui
├── campaigns/                # templates de campanha
├── docs/                    # architecture, sales-process, roadmap, security
├── supabase/schema.sql      # schema completo do banco
└── tests/
```

---

## 🤖 12 Agentes IA

Marketing Director · Content Strategist · Copywriter · Creative Agent · Social Media Agent · Traffic Manager · Lead Prospector · Lead Qualifier · Sales Agent · Follow-up Agent · Analytics Agent · Customer Success Agent

Cada agente tem `systemPrompt`, `capabilities` e status próprios em `agents/<nome>/index.ts`. Índice central em `agents/index.ts` (`ALL_AGENTS`, `getAgentByRole()`).

---

## 📱 Aplicações

### Growth Dashboard (já com código funcional)
- KPIs (leads, qualificados, vendas, conversão)
- Pipeline de leads visual (7 estágios)
- Tabela de leads recentes
- Lê direto do Supabase (`leads` table)

### Content Studio, Sales CRM, Campaign Manager
- Estrutura de pastas criada, implementação nas próximas etapas

---

## 🎯 MVP — 11 Objetivos

1. Cadastrar empresa, produto, público e oferta
2. Criar campanha e calendário de conteúdo
3. Gerar textos, imagens, vídeos e anúncios
4. Publicar ou programar conteúdos
5. Captar leads por formulário, WhatsApp e redes sociais
6. Registrar cada lead no CRM
7. Qualificar automaticamente o interessado
8. Fazer atendimento comercial
9. Enviar proposta e link de pagamento
10. Executar follow-ups
11. Exibir vendas, CAC, conversão e retorno das campanhas

---

## 🚀 Setup

```bash
npm install
cp .env.example .env.local
# preencha as variáveis (Supabase, Anthropic, integrações)

# Rodar o schema no Supabase (SQL Editor) antes de tudo:
# cole o conteúdo de supabase/schema.sql

npm run dev
```

### Rodar só o dashboard

```bash
cd apps/growth-dashboard
npm install
npm run dev
# http://localhost:3001
```

---

## 📖 Documentação

- [Arquitetura Técnica](./docs/architecture/ARCHITECTURE.md)
- [Processo de Vendas](./docs/sales-process/SALES_PROCESS.md)
- [Roadmap](./docs/roadmap/ROADMAP.md)

---

## 🗂️ Organização Jarvis Labs

```
jarvis-labs/
├── jarvis-core
├── jarvis-saas-builder
└── jarvis-growth-engine   ← este repositório
```

Separa claramente: infraestrutura compartilhada (Core), criação de SaaS (SaaS Builder) e operação de marketing/vendas (Growth Engine).

---

**Jarvis Growth Engine — Crescimento automático para SaaS** 🚀
