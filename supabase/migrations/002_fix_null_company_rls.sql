-- ============================================================
-- MIGRATION 002 — Corrige leads/campanhas invisíveis quando
-- company_id é NULL (ex: leads capturados via /capture ou
-- WhatsApp antes de o onboarding de empresa estar vinculado).
--
-- Problema: a policy original exige
--   company_id in (select company_id from profiles where id = auth.uid())
-- e no Postgres, `NULL IN (...)` nunca é verdadeiro — então qualquer
-- lead/campanha sem company_id ficava invisível para todo mundo,
-- mesmo autenticado. Isso incluía leads capturados pelo formulário
-- público e pelo webhook do WhatsApp, que não enviam company_id.
--
-- Correção: permite que registros com company_id NULL sejam vistos
-- por qualquer usuário autenticado (tratados como "não atribuídos",
-- visíveis para triagem). Isso é seguro no estágio atual do MVP
-- (uso single-tenant); quando o produto virar multi-tenant de fato,
-- endurecer essa policy para exigir um papel de admin, por exemplo.
--
-- Rode este arquivo DEPOIS de supabase/schema.sql.
-- ============================================================

drop policy if exists "leads_by_company" on leads;
create policy "leads_by_company" on leads
  for all using (
    company_id is null
    or company_id in (select company_id from profiles where id = auth.uid())
  );

drop policy if exists "campaigns_by_company" on campaigns;
create policy "campaigns_by_company" on campaigns
  for all using (
    company_id is null
    or company_id in (select company_id from profiles where id = auth.uid())
  );

drop policy if exists "agent_tasks_by_company" on agent_tasks;
create policy "agent_tasks_by_company" on agent_tasks
  for all using (
    company_id is null
    or company_id in (select company_id from profiles where id = auth.uid())
  );

drop policy if exists "sales_metrics_by_company" on sales_metrics;
create policy "sales_metrics_by_company" on sales_metrics
  for all using (
    company_id is null
    or company_id in (select company_id from profiles where id = auth.uid())
  );

-- As policies de tabelas filhas (lead_interactions_by_lead, proposals_by_lead,
-- payments_by_lead, content_calendar_by_campaign, content_assets_by_calendar,
-- campaign_metrics_by_campaign) já dependem das subqueries acima via
-- "lead_id in (select id from leads where ...)" / "campaign_id in (select id
-- from campaigns where ...)" — então corrigindo as 4 policies base, as
-- filhas passam a funcionar corretamente também, sem precisar recriá-las.
