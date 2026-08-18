# 💼 Sales CRM — Pipeline, Propostas e Pagamento

## O que foi implementado

### App `apps/sales-crm` (porta 3002)

- **`/`** — Kanban do pipeline (Novo → Qualificando → Qualificado → Demo → Proposta → Negociação → Ganho), lendo direto da tabela `leads`
- **`/leads/[id]`** — detalhe do lead: score, tier, estágio, histórico de interações, e o **gerador de proposta**

### Gerador de Proposta (fluxo completo)

Na página do lead, o vendedor:
1. Escolhe um plano (PME / Growth / Enterprise)
2. Opcionalmente descreve a necessidade identificada
3. Clica em "Gerar proposta + link de pagamento"

O botão dispara `POST /api/proposals`, que:

```
1. Busca dados do lead
2. Sales Agent (Claude) redige o texto da proposta personalizada
3. Stripe cria um Payment Link (preço ad-hoc, sem precisar cadastrar produto antes)
4. Proposta salva na tabela `proposals` (com o link)
5. Lead avança para pipeline_stage = "proposal"
6. Interação registrada em `lead_interactions`
```

O vendedor pode copiar o texto + link com um clique e colar no WhatsApp/email do lead.

---

## packages/ai-core — novidades

- **`generate-proposal.ts`** — `generateProposal()` usa o `SalesAgent` para redigir o texto (máx. 150 palavras, sem saudação genérica, CTA claro)
- **`payment-link.ts`** — `createPaymentLink()` usa a SDK do Stripe para criar um Payment Link dinamicamente (suporta mensal, anual ou avulso)

---

## Variáveis necessárias (sales-crm)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=        # para o Sales Agent redigir a proposta
STRIPE_SECRET_KEY=        # para gerar o link de pagamento real
```

⚠️ **Ambas as chamadas de IA/Stripe são best-effort**: se `ANTHROPIC_API_KEY` ou `STRIPE_SECRET_KEY` não estiverem configuradas, a proposta ainda é salva no banco (sem texto ou sem link), e a UI mostra um aviso — nada quebra.

---

## Testar localmente

```bash
cd apps/sales-crm
npm install
npm run dev
# http://localhost:3002
```

Pré-requisito: já ter leads no banco (via `/capture` do growth-dashboard, ou inseridos manualmente no Supabase).

---

## Próximo (ainda não implementado)

- Botão para enviar a proposta automaticamente por WhatsApp/email (hoje é copiar-e-colar manual)
- Webhook do Stripe para marcar `payments.status = 'paid'` e mover lead para `won` automaticamente
- Drag-and-drop entre colunas do Kanban (hoje a mudança de estágio só acontece via `/api/proposals` ou updates diretos)
