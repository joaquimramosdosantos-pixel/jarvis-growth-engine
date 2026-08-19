# Migrations

Execute nesta ordem, no SQL Editor do Supabase:

1. **`../schema.sql`** — schema completo inicial (tabelas, triggers, RLS, índices)
2. **`002_fix_null_company_rls.sql`** — corrige um bug de RLS onde leads/campanhas
   sem `company_id` (ex: capturados via `/capture` ou webhook do WhatsApp antes do
   onboarding) ficavam invisíveis para qualquer usuário autenticado

Se você já rodou `schema.sql` antes desta correção existir, basta rodar o
`002_fix_null_company_rls.sql` agora — ele só recria as 4 policies afetadas,
não mexe em dados existentes.
