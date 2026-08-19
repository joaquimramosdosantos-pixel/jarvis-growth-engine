# 🏁 MVP Fechado — Onboarding, Campaign Manager, Publicação, Follow-up, CAC/ROI

## 1. Onboarding de Empresa/Produto

- **`/login`** e **`/onboarding`** no `growth-dashboard`
- Fluxo: signup/login (Supabase Auth) → onboarding preenche `companies` → vincula ao `profiles.company_id`
- **`POST /api/companies`** — cria empresa e vincula ao usuário
- **`GET /api/companies?userId=...`** — busca a empresa do usuário logado

---

## 2. Campaign Manager (`apps/campaign-manager`, porta 3004)

- **`/`** — lista campanhas + formulário de criação (nome, objetivo, canais, orçamento)
- **`/campaigns/[id]`** — calendário de conteúdo da campanha, com botões "Gerar texto" e "Publicar" por item
- Ao criar a campanha com "Gerar calendário inicial" marcado, o **Marketing Director Agent** sugere 7 dias de conteúdo (`generateCalendar()` em `ai-core`)

---

## 3. Publicação de Conteúdo

- **`packages/ai-core/publish-content.ts`** — `publishContent()`
  - **Instagram/Facebook**: publica de verdade via Meta Graph API (precisa de `META_ACCESS_TOKEN` + `META_BUSINESS_ACCOUNT_ID`; Instagram exige imagem)
  - **Email/Blog/WhatsApp**: neste MVP não há publicação automática — o texto é gerado e marcado como "Agendado (manual)", para o usuário copiar e publicar por fora
- **`POST /api/content-calendar/[id]/publish`** no `campaign-manager` — executa a publicação e atualiza o status do item

---

## 4. Follow-up Automático (sequências agendadas)

- **`packages/ai-core/run-follow-ups.ts`** — regras de inatividade (D+1/D+2, D+3/D+4, D+7/D+8) cruzadas com o estágio do lead
- **`GET /api/cron/follow-ups`** no `growth-dashboard` — processa todos os leads ativos, gera a mensagem com o **Follow-up Agent** e envia via WhatsApp (se houver telefone) ou deixa registrada para email
- **`vercel.json`** do growth-dashboard já configura um Cron Job diário (13h UTC) chamando essa rota
- Proteção opcional via `CRON_SECRET` (header `Authorization: Bearer <secret>`)

### Configurar no Vercel

O arquivo `vercel.json` já está pronto. Basta:
1. Definir `CRON_SECRET` nas env vars do projeto (opcional, mas recomendado)
2. Fazer o deploy — a Vercel lê o `crons` automaticamente

---

## 5. CAC / LTV / ROI Reais

- **`GET /api/metrics?companyId=...&days=30`** no `growth-dashboard`
- Calcula a partir de dados reais:
  - **Receita** = soma de `payments` com `status = 'paid'`
  - **CAC** = `totalSpend / número de pagamentos`
  - **LTV** = `receita / número de pagamentos`
  - **ROI** = `(receita - spend) / spend × 100`
- O dashboard principal (`/`) agora busca essas métricas e exibe em um segundo bloco de cards
- Se não houver `spend` registrado em `campaign_metrics`, a API retorna uma nota explicando que CAC/ROI ainda não podem ser calculados (em vez de mostrar um número enganoso)

---

## Variáveis novas necessárias

```
# growth-dashboard
CRON_SECRET=                     # opcional, protege o endpoint de cron

# campaign-manager
META_ACCESS_TOKEN=
META_BUSINESS_ACCOUNT_ID=
```

---

## ✅ Status final dos 11 objetivos do MVP

| # | Objetivo | Status |
|---|----------|--------|
| 1 | Cadastro de empresa, produto, público, oferta | ✅ `/onboarding` |
| 2 | Criar campanha e calendário de conteúdo | ✅ Campaign Manager |
| 3 | Gerar textos, imagens, vídeos, anúncios | ✅ textos (imagens/vídeos: fora do escopo deste MVP) |
| 4 | Publicar ou programar conteúdos | ✅ Instagram/Facebook automático; demais canais manual assistido |
| 5 | Captar leads (formulário, WhatsApp, redes) | ✅ |
| 6 | Registrar lead no CRM | ✅ |
| 7 | Qualificar automaticamente | ✅ |
| 8 | Atendimento comercial | ✅ Sales CRM |
| 9 | Proposta + link de pagamento | ✅ |
| 10 | Follow-ups | ✅ cron diário automático |
| 11 | Dashboard com CAC, conversão, ROI | ✅ dados reais (quando spend estiver registrado) |

**11/11 implementados** — alguns com ressalvas explícitas (ex: Instagram exige imagem; CAC/ROI dependem do usuário registrar o spend das campanhas).
