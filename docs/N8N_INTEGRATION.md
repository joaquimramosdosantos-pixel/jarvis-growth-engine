# 🔗 Integração com n8n

## O que já está pronto (integração real, não só planejada)

### 1. Jarvis → n8n (webhook de saída)

O backend do Jarvis já dispara eventos para o n8n via `notifyN8n()`
(`packages/ai-core/n8n-client.ts`), sempre que:

| Evento | Disparado em | Payload |
|---|---|---|
| `hot_lead_qualified` | `POST /api/leads` e webhook do WhatsApp, quando `score_tier === "hot"` | `leadId, name, email/phone, score, reasoning, source` |
| `proposal_sent` | `POST /api/proposals` (Sales CRM), toda vez que uma proposta é gerada | `leadId, leadName, leadEmail, planName, price, paymentLink` |

Isso é **best-effort**: se `N8N_WEBHOOK_URL` não estiver configurada, ou o n8n estiver
fora do ar, o Jarvis continua funcionando normalmente — só a notificação externa
é perdida (não há retry nem fila neste MVP).

### 2. n8n → Jarvis (3 workflows prontos para importar)

Em `automations/n8n/`:

| Arquivo | O que faz |
|---|---|
| `jarvis-hot-lead-alert.json` | Recebe o evento `hot_lead_qualified` do Jarvis e notifica Slack + Email |
| `jarvis-daily-follow-ups.json` | Dispara diariamente `/api/cron/follow-ups` (alternativa ao Vercel Cron) |
| `jarvis-external-lead-capture.json` | Ponte: recebe lead de uma ferramenta externa (Typeform, planilha, etc) e envia para `POST /api/leads` |

---

## Como configurar (passo a passo)

### Passo 1 — Subir o n8n

Você precisa de uma instância do n8n rodando (self-hosted ou [n8n.cloud](https://n8n.cloud)).

```bash
# Self-hosted via Docker (rápido para testar)
docker run -it --rm -p 5678:5678 n8nio/n8n
```

Acesse `http://localhost:5678` e crie sua conta.

### Passo 2 — Importar os workflows

Para cada arquivo `.json` em `automations/n8n/`:

1. No n8n, clique em **Workflows → Import from File**
2. Selecione o `.json`
3. Ajuste o que estiver marcado com `notes` amarelas nos nodes (credenciais de Slack/Email, URLs com `SEU-DOMINIO-...`)

### Passo 3 — Pegar a URL do webhook

No workflow **`jarvis-hot-lead-alert`**, clique no node **Webhook** → copie a
**Production URL** (algo como `https://seu-n8n.app/webhook/jarvis/hot-lead`).

### Passo 4 — Configurar no Jarvis

Nas env vars do **growth-dashboard** e do **sales-crm** (são os 2 apps que disparam eventos):

```
N8N_WEBHOOK_URL=https://seu-n8n.app/webhook/jarvis/hot-lead
N8N_API_KEY=            # opcional, se você configurar Header Auth no webhook do n8n
```

### Passo 5 — Ativar os workflows no n8n

Clique em **Active** em cada workflow importado.

### Passo 6 — Testar

Preencha o formulário `/capture` do growth-dashboard com dados que gerem um
score alto (ex: mensagem clara de interesse, cargo de decisor) — se o Lead
Qualifier classificar como `hot`, você deve ver a notificação chegar no
Slack/Email configurados no n8n em poucos segundos.

---

## Por que best-effort e não uma fila de verdade?

Uma fila de mensagens (BullMQ, SQS) com retry automático é o próximo passo
natural para produção real — está no roadmap (`docs/roadmap/ROADMAP.md`,
Fase 3). Neste MVP, o objetivo era provar a integração ponta a ponta; se ela
evoluir para lidar com escala/confiabilidade maior, vale revisitar esse ponto.
