# Migrations

## Integração com o Jarvis Core (mudança importante)

A partir desta versão, o `jarvis-growth-engine` **não tem mais banco de
dados próprio para identidade** (`companies`/`profiles` foram removidos).
Ele roda no MESMO projeto Supabase do `jarvis-core`, reaproveitando:

- `organizations`, `memberships`, `profiles` (identidade e organizações)
- `is_org_member(org_id)`, `has_org_role(org_id, roles[])` (funções usadas
  nas policies de RLS deste repositório)

## Ordem de execução, do zero

1. Rode primeiro o schema do **jarvis-core** no projeto Supabase:
   - `jarvis-core/supabase/schema.sql`
2. Só depois rode o schema deste repositório:
   - `jarvis-growth-engine/supabase/schema.sql` (ou a migration equivalente
     `20250102000000_growth_engine_integrated_with_core.sql`, mesma
     convenção de timestamp do Supabase CLI)

Se você já tinha o growth-engine rodando com o schema antigo (com
`companies`/`profiles` próprios, antes da integração), **não dá pra só
rodar esta migration por cima** — as tabelas antigas usavam `company_id`,
as novas usam `organization_id`, e a estrutura de identidade mudou de
verdade. O caminho mais simples é: `drop schema public cascade; create
schema public;` no projeto (apaga tudo) e rodar os 2 schemas do zero, na
ordem acima. Combinado com o Carlos: dados de teste antigos podem ser
descartados nessa migração.

## Não rode mais

Os arquivos antigos `20250101000000_initial_schema.sql`,
`20250101000001_fix_null_company_rls.sql`,
`20250101000002_fix_null_company_rls_children.sql` e `../seed.sql` foram
removidos — pertenciam à versão anterior (com banco de dados próprio,
antes da integração com o Core).
