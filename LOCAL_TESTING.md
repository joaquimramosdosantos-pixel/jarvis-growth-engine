# 🧪 Testar Tudo Localmente — Jarvis Growth Engine

Guia para rodar os 4 apps na sua máquina, com dados reais no Supabase.

---

## Pré-requisitos

- Node.js 18+ instalado (`node --version`)
- Git instalado (`git --version`)
- Uma conta no Supabase (gratuita, supabase.com)
- Uma Anthropic API key (console.anthropic.com) — necessária para os agentes
  funcionarem de verdade (qualificação, propostas, conteúdo). Sem ela, os
  endpoints ainda respondem, mas sem os textos gerados por IA.

Os outros (Stripe, WhatsApp, Meta Ads, n8n) são opcionais — o sistema roda
sem eles, só as funcionalidades específicas ficam limitadas (ver tabela no final).

---

## Passo 1 — Extrair e instalar

```bash
unzip jarvis-growth-engine.zip
cd jarvis-growth-engine
npm install
```

Isso instala as dependências dos 4 apps + do pacote ai-core de uma vez
(workspaces do npm).

---

## Passo 2 — Configurar o Supabase

Você tem 2 opções:

### Opção A — Supabase local via Docker (recomendado para testes)

Não precisa de conta, dados de demonstração já vêm prontos. Veja o guia
completo em `SUPABASE_LOCAL.md`. Resumo:

```bash
bash setup-supabase-local.sh
```

Esse comando já sobe o banco, aplica o schema e escreve os 4 `.env.local`
sozinho — se for por este caminho, pule direto para o Passo 4 deste guia
(o Passo 3 já fica pronto automaticamente).

### Opção B — Supabase na nuvem (supabase.com)

Use esta opção se quiser um banco persistente e acessível de qualquer
lugar, ou testar mais próximo do ambiente de produção.

### 2.1 Criar o projeto

1. supabase.com → New Project
2. Aguarde provisionar (~2 min)

### 2.2 Rodar o schema

No SQL Editor do Supabase, nesta ordem:

1. Cole todo o conteúdo de `supabase/schema.sql` e clique em Run
2. Cole todo o conteúdo de `supabase/migrations/20250101000001_fix_null_company_rls.sql` e clique em Run
3. Cole todo o conteúdo de `supabase/migrations/20250101000002_fix_null_company_rls_children.sql` e clique em Run

### 2.3 Copiar as credenciais

Project Settings → API, guarde em algum lugar por enquanto:
- Project URL
- anon public key
- service_role key (nunca comite isso em lugar nenhum)

Authentication → Providers: confirme que Email está habilitado (deve estar
por padrão).

---

## Passo 3 — Criar os .env.local (automático)

*(Pule este passo se você usou `setup-supabase-local.sh` no Passo 2 —
Opção A — ele já criou os 4 `.env.local` sozinho.)*

Se você foi pela Opção B (Supabase na nuvem), rode o script que já preparei
— ele pergunta os valores uma vez e distribui para os 4 apps, já com as
portas certas:

```bash
bash setup-local.sh
```

Ele vai pedir, nesta ordem: Supabase URL, Supabase anon key, Supabase service
role key, Anthropic API key, e depois os opcionais (pode dar Enter para pular
todos os opcionais e testar só o core do sistema primeiro).

### Alternativa manual

Se preferir copiar manualmente, cada app tem seu .env.example:

```bash
cp apps/growth-dashboard/.env.example apps/growth-dashboard/.env.local
cp apps/sales-crm/.env.example apps/sales-crm/.env.local
cp apps/content-studio/.env.example apps/content-studio/.env.local
cp apps/campaign-manager/.env.example apps/campaign-manager/.env.local
```

Depois edite cada .env.local preenchendo os valores. Não esqueça de
adicionar as 4 variáveis de navegação cruzada em TODOS os apps:
```
NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3001
NEXT_PUBLIC_SALES_CRM_URL=http://localhost:3002
NEXT_PUBLIC_CONTENT_STUDIO_URL=http://localhost:3003
NEXT_PUBLIC_CAMPAIGN_MANAGER_URL=http://localhost:3004
```

---

## Passo 4 — Subir os 4 apps de uma vez

Na raiz do monorepo:

```bash
npm run dev
```

Isso usa o Turbo para rodar os 4 apps em paralelo:

| App | URL |
|---|---|
| Growth Dashboard | http://localhost:3001 |
| Sales CRM | http://localhost:3002 |
| Content Studio | http://localhost:3003 |
| Campaign Manager | http://localhost:3004 |

Se preferir rodar só um app por vez (mais fácil de ler os logs):
```bash
cd apps/growth-dashboard && npm run dev
```

---

## Passo 5 — Roteiro de teste completo

Siga nesta ordem — cada passo alimenta o próximo.

### 5.1 Criar conta e empresa
1. Abra http://localhost:3001/login
2. Crie uma conta (email + senha)
3. Você é redirecionado para /onboarding — preencha os dados da empresa
   (nome, produto, público-alvo, oferta)
4. Ao concluir, você cai no dashboard principal (/)

### 5.2 Capturar um lead
1. Em outra aba (ou anônima, para simular um visitante), abra
   http://localhost:3001/capture
2. Preencha com dados que pareçam um lead qualificado (ex: nome, email
   corporativo, cargo "CEO", mensagem clara de interesse em comprar)
3. Envie — a resposta na tela deve confirmar recebimento

### 5.3 Ver o lead qualificado
1. Volte para a aba logada, recarregue http://localhost:3001
2. O lead deve aparecer no pipeline e na tabela "Leads Recentes", já com
   score e tier (se ANTHROPIC_API_KEY estiver configurada)

Se o lead não aparecer: confira se rodou as migrations
20250101000001_fix_null_company_rls.sql e
20250101000002_fix_null_company_rls_children.sql (é a causa mais comum).

### 5.4 Testar o Sales CRM
1. Clique no AppSwitcher (menu no topo) → Sales CRM (ou acesse
   http://localhost:3002 diretamente)
2. O lead deve aparecer no Kanban, na coluna correspondente
3. Clique no lead → escolha um plano → clique em "Gerar proposta + link de
   pagamento"
4. Se ANTHROPIC_API_KEY estiver configurada, o texto da proposta aparece
   na tela. Se STRIPE_SECRET_KEY também estiver, um link de pagamento real
   é gerado

### 5.5 Testar o Content Studio
1. AppSwitcher → Content Studio (ou http://localhost:3003)
2. Escolha canal + formato, descreva um tema
3. Clique em "Gerar conteúdo"
4. Deve aparecer o briefing estratégico + o texto final (e, para
   story/video/ad, também um briefing visual)

### 5.6 Testar o Campaign Manager
1. AppSwitcher → Campaign Manager (ou http://localhost:3004)
2. Clique em "Nova campanha", preencha nome/objetivo/canais/orçamento
3. Marque "Gerar calendário inicial de conteúdo com IA"
4. Crie — você deve cair na lista de campanhas com a nova campanha aparecendo
5. Clique nela → deve mostrar o calendário de 7 dias já sugerido pelo
   Marketing Director Agent
6. Clique em "Gerar texto" em algum item → depois "Publicar"
   (publicação real só funciona com META_ACCESS_TOKEN configurado; sem
   isso, fica marcado como "Agendado (manual)")

### 5.7 Testar o WhatsApp (opcional, exige túnel público)

Webhooks da Meta exigem uma URL pública (não aceitam localhost). Use um
túnel temporário:

```bash
npx ngrok http 3001
```

Copie a URL https://xxxx.ngrok.io gerada e configure no painel da Meta como
https://xxxx.ngrok.io/api/whatsapp/webhook, com o mesmo
WHATSAPP_WEBHOOK_VERIFY_TOKEN do seu .env.local.

### 5.8 Testar o cron de follow-up manualmente

Sem esperar o agendamento, você pode chamar direto:

```bash
curl http://localhost:3001/api/cron/follow-ups \
  -H "Authorization: Bearer SEU_CRON_SECRET"
```
(o valor de CRON_SECRET está no .env.local do growth-dashboard, gerado
automaticamente pelo setup-local.sh)

### 5.9 Testar o n8n (opcional)

Siga docs/N8N_INTEGRATION.md. Resumo rápido para teste local:
```bash
docker run -it --rm -p 5678:5678 n8nio/n8n
```
Importe automations/n8n/jarvis-hot-lead-alert.json, pegue a URL do webhook,
cole em N8N_WEBHOOK_URL nos .env.local de growth-dashboard e sales-crm,
reinicie os apps (Ctrl+C e npm run dev de novo), capture um lead bem
qualificado e veja a notificação chegar.

---

## O que funciona sem as chaves opcionais

| Sem esta variável... | O que fica limitado |
|---|---|
| ANTHROPIC_API_KEY | Leads não são qualificados (score fica 0), propostas/conteúdo não geram texto, agentes não respondem |
| STRIPE_SECRET_KEY | Proposta é criada, mas sem link de pagamento real |
| WHATSAPP_* | Canal WhatsApp não funciona (form /capture continua funcionando normalmente) |
| META_* | Publicação automática em Instagram/Facebook e criação de campanhas de Ads não funcionam (texto ainda é gerado) |
| N8N_WEBHOOK_URL | Nenhuma notificação externa é disparada (tudo continua salvo no banco normalmente) |

Só ANTHROPIC_API_KEY + Supabase são realmente essenciais para testar o
fluxo principal (captação → qualificação → CRM → proposta → conteúdo → campanha).

---

## Parar os apps

Ctrl+C no terminal onde rodou npm run dev encerra os 4 processos do Turbo
de uma vez.

---

## Problemas comuns

### "Cannot find module '@jarvis/ai-core'"
Rode npm install na raiz do monorepo (não dentro de apps/algum-app) — é o
npm install da raiz que cria os symlinks dos workspaces.

### Porta já em uso (EADDRINUSE)
Outro processo já está usando 3001-3004. Descubra com lsof -i :3001
(Mac/Linux) e finalize, ou rode só os apps que precisa individualmente.

### Lead aparece com score 0 e tier "cold" sempre
ANTHROPIC_API_KEY provavelmente não está configurada ou é inválida —
confira o .env.local do growth-dashboard.

### AppSwitcher não troca de app
As NEXT_PUBLIC_* só são lidas quando o servidor Next inicia — se você
editou o .env.local com os apps já rodando, precisa parar (Ctrl+C) e rodar
npm run dev de novo.
