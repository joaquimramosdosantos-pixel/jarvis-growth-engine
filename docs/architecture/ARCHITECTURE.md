# 🏗️ Arquitetura Técnica — Jarvis Growth Engine

## Camadas

```
Apps (Next.js)  →  Agentes IA + Automações + Integrações  →  Supabase + n8n + APIs externas
```

## Stack
- **Frontend:** Next.js 14, React, Tailwind CSS
- **Backend:** Node.js, TypeScript
- **Database:** Supabase (Postgres + RLS)
- **IA:** Anthropic Claude API
- **Automações:** n8n
- **Monorepo:** Turbo (workspaces em `apps/*`, `packages/*`)

## Fluxo 1 — Criação de Campanha
```
Usuário cria campanha → Marketing Director Agent coordena
Content Strategist → Copywriter → Creative Agent
→ Content Calendar preenchido → Publicação agendada
```

## Fluxo 2 — Captação de Lead
```
Formulário / WhatsApp / Rede Social → novo lead no CRM
→ Lead Prospector (valida) → Lead Qualifier (score 0-100)
→ Se quente: alerta para Sales Agent → atendimento
```

## Fluxo 3 — Analytics
```
Analytics Agent extrai métricas diárias/semanais
→ Calcula CAC, LTV, ROI, conversão
→ Recomendações → Dashboard atualizado em tempo real
```

## Segurança
- RLS por `company_id` em todas as tabelas
- JWT (Supabase Auth)
- Rate limiting em APIs de agentes
- LGPD/GDPR ready

## Deployment
- Frontend: Vercel
- Backend/Workers: Railway ou Render
- Database: Supabase
- Automação: n8n.cloud
