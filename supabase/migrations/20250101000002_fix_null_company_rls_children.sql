-- ============================================================
-- MIGRATION 003 — Corrige RLS das tabelas FILHAS (content_calendar,
-- content_assets, lead_interactions, proposals, payments,
-- campaign_metrics) para também aceitar registros vinculados a
-- leads/campanhas sem company_id.
--
-- Contexto: a migration 002 corrigiu as tabelas BASE (leads,
-- campaigns, agent_tasks, sales_metrics) para tratar company_id IS
-- NULL como "não atribuído, visível para qualquer autenticado".
-- Mas as tabelas filhas tinham subqueries próprias que repetiam a
-- condição antiga (`company_id in (...)`, sem o `or company_id is
-- null`), então mesmo com a campanha/lead visível, os registros
-- filhos (ex: itens do calendário de conteúdo de uma campanha sem
-- empresa) continuavam invisíveis.
--
-- Rode este arquivo DEPOIS de schema.sql e 002_fix_null_company_rls.sql.
-- ============================================================

drop policy if exists "content_calendar_by_campaign" on content_calendar;
create policy "content_calendar_by_campaign" on content_calendar for all using (
  campaign_id in (
    select id from campaigns where company_id is null
    or company_id in (select company_id from profiles where id = auth.uid())
  )
);

drop policy if exists "content_assets_by_calendar" on content_assets;
create policy "content_assets_by_calendar" on content_assets for all using (
  content_calendar_id in (
    select id from content_calendar where campaign_id in (
      select id from campaigns where company_id is null
      or company_id in (select company_id from profiles where id = auth.uid())
    )
  )
);

drop policy if exists "lead_interactions_by_lead" on lead_interactions;
create policy "lead_interactions_by_lead" on lead_interactions for all using (
  lead_id in (
    select id from leads where company_id is null
    or company_id in (select company_id from profiles where id = auth.uid())
  )
);

drop policy if exists "proposals_by_lead" on proposals;
create policy "proposals_by_lead" on proposals for all using (
  lead_id in (
    select id from leads where company_id is null
    or company_id in (select company_id from profiles where id = auth.uid())
  )
);

drop policy if exists "payments_by_lead" on payments;
create policy "payments_by_lead" on payments for all using (
  lead_id in (
    select id from leads where company_id is null
    or company_id in (select company_id from profiles where id = auth.uid())
  )
);

drop policy if exists "campaign_metrics_by_campaign" on campaign_metrics;
create policy "campaign_metrics_by_campaign" on campaign_metrics for all using (
  campaign_id in (
    select id from campaigns where company_id is null
    or company_id in (select company_id from profiles where id = auth.uid())
  )
);
