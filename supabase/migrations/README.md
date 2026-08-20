# Migrations

## Se você está usando Supabase local via CLI (setup-supabase-local.sh)

Não precisa fazer nada manualmente — `supabase db reset` já aplica, nesta ordem:

1. `20250101000000_initial_schema.sql` (schema completo: tabelas, triggers, RLS, índices)
2. `20250101000001_fix_null_company_rls.sql` (corrige RLS das tabelas base — leads, campaigns, agent_tasks, sales_metrics — para aceitar company_id nulo)
3. `20250101000002_fix_null_company_rls_children.sql` (mesma correção nas tabelas filhas — content_calendar, content_assets, lead_interactions, proposals, payments, campaign_metrics)
4. `../seed.sql` (dados de demonstração — só em ambiente local)

Os arquivos usam prefixo de timestamp (20250101...) porque é a convenção
que o Supabase CLI exige para ordenar e aplicar migrations automaticamente.

## Se você está usando Supabase na nuvem (supabase.com)

Execute manualmente no SQL Editor, nesta ordem:

1. **../schema.sql** — mesmo conteúdo de 20250101000000_initial_schema.sql,
   mantido também na raiz de supabase/ para facilitar copiar e colar
2. **20250101000001_fix_null_company_rls.sql** — corrige um bug de RLS onde
   leads/campanhas sem company_id (ex: capturados via /capture ou webhook
   do WhatsApp antes do onboarding, ou campanhas criadas via API sem
   empresa vinculada) ficavam invisíveis para qualquer usuário autenticado
3. **20250101000002_fix_null_company_rls_children.sql** — a migration 002
   corrigiu só as tabelas base (leads, campaigns). Esta corrige as tabelas
   filhas (content_calendar, content_assets, lead_interactions, proposals,
   payments, campaign_metrics), que tinham a mesma lógica antiga repetida
   em subqueries próprias — por isso, mesmo com a campanha/lead visível,
   os registros filhos (ex: itens do calendário de conteúdo) continuavam
   escondidos até essa correção.

Se você já rodou schema.sql antes destas correções existirem, basta rodar
as migrations 001 e 002 agora — elas só recriam as policies afetadas, não
mexem em dados existentes.

Não rode seed.sql em produção — é só para desenvolvimento local.
