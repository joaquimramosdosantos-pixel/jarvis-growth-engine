# Migrations

## Se você está usando Supabase local via CLI (setup-supabase-local.sh)

Não precisa fazer nada manualmente — `supabase db reset` já aplica, nesta ordem:

1. `20250101000000_initial_schema.sql` (schema completo: tabelas, triggers, RLS, índices)
2. `20250101000001_fix_null_company_rls.sql` (corrige RLS de leads/campanhas sem company_id)
3. `../seed.sql` (dados de demonstração — só em ambiente local)

Os arquivos usam prefixo de timestamp (20250101...) porque é a convenção
que o Supabase CLI exige para ordenar e aplicar migrations automaticamente.

## Se você está usando Supabase na nuvem (supabase.com)

Execute manualmente no SQL Editor, nesta ordem:

1. **../schema.sql** — mesmo conteúdo de 20250101000000_initial_schema.sql,
   mantido também na raiz de supabase/ para facilitar copiar e colar
2. **20250101000001_fix_null_company_rls.sql** — corrige um bug de RLS onde
   leads/campanhas sem company_id (ex: capturados via /capture ou webhook
   do WhatsApp antes do onboarding) ficavam invisíveis para qualquer usuário
   autenticado

Se você já rodou schema.sql antes desta correção existir, basta rodar o
20250101000001_fix_null_company_rls.sql agora — ele só recria as 4 policies
afetadas, não mexe em dados existentes.

Não rode seed.sql em produção — é só para desenvolvimento local.
