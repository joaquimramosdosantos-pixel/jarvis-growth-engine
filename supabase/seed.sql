-- ============================================================
-- SEED DATA — Dados de demonstração para ambiente LOCAL
-- Rodado automaticamente pelo `supabase db reset` (CLI local).
-- NUNCA rode isto em produção.
--
-- Como os leads aqui não têm company_id, eles ficam visíveis para
-- QUALQUER usuário autenticado (graças à migration
-- 20250101000001_fix_null_company_rls.sql) — então assim que você
-- criar sua conta local e logar, já vai ver o pipeline populado.
-- ============================================================

insert into leads (id, name, email, phone, source, score, score_tier, pipeline_stage, created_at)
values
  ('11111111-1111-1111-1111-111111111111', 'Marina Costa', 'marina@techstartup.com.br', '5511988887777', 'form', 85, 'hot', 'proposal', now() - interval '2 days'),
  ('22222222-2222-2222-2222-222222222222', 'Rafael Souza', 'rafael@consultoriaerp.com', '5521977776666', 'whatsapp', 62, 'warm', 'qualified', now() - interval '5 days'),
  ('33333333-3333-3333-3333-333333333333', 'Juliana Alves', 'juliana@gmail.com', null, 'instagram', 30, 'cold', 'new', now() - interval '1 day'),
  ('44444444-4444-4444-4444-444444444444', 'Pedro Lima', 'pedro@agenciamkt.com.br', '5531966665555', 'referral', 90, 'hot', 'won', now() - interval '20 days'),
  ('55555555-5555-5555-5555-555555555555', 'Carla Mendes', 'carla@lojaonline.com', '5541955554444', 'facebook', 45, 'warm', 'demo', now() - interval '8 days')
on conflict (id) do nothing;

insert into lead_interactions (lead_id, channel, direction, message, agent, created_at)
values
  ('11111111-1111-1111-1111-111111111111', 'system', 'inbound', 'Qualificação automática: score 85 (hot). Cargo de decisão, mensagem com intenção clara de compra.', 'lead-qualifier', now() - interval '2 days'),
  ('11111111-1111-1111-1111-111111111111', 'system', 'outbound', 'Proposta gerada: Growth — R$ 897', 'sales-agent', now() - interval '1 day'),
  ('22222222-2222-2222-2222-222222222222', 'whatsapp', 'inbound', 'Oi, vi o anúncio de vocês, queria saber mais sobre o plano PME', null, now() - interval '5 days'),
  ('22222222-2222-2222-2222-222222222222', 'system', 'inbound', 'Qualificação automática: score 62 (warm). Interesse claro, mas empresa pequena.', 'lead-qualifier', now() - interval '5 days'),
  ('44444444-4444-4444-4444-444444444444', 'email', 'outbound', 'Bem-vindo! Aqui estão os primeiros passos para configurar sua conta.', 'follow-up-agent', now() - interval '19 days')
on conflict do nothing;

insert into proposals (lead_id, plan_name, price, payment_link, status, created_at)
values
  ('11111111-1111-1111-1111-111111111111', 'Growth', 897, null, 'sent', now() - interval '1 day')
on conflict do nothing;

insert into payments (lead_id, amount, gateway, status, paid_at, created_at)
values
  ('44444444-4444-4444-4444-444444444444', 897, 'stripe', 'paid', now() - interval '18 days', now() - interval '18 days')
on conflict do nothing;

insert into campaigns (id, name, objective, channels, status, budget, created_at)
values
  ('aaaaaaaa-1111-1111-1111-111111111111', 'Lançamento Growth Engine', 'gerar 50 leads qualificados no mês', array['instagram','email'], 'active', 1500, now() - interval '10 days')
on conflict (id) do nothing;

insert into content_calendar (campaign_id, scheduled_date, channel, content_type, content_brief, status, created_at)
values
  ('aaaaaaaa-1111-1111-1111-111111111111', now() + interval '1 day', 'instagram', 'post', 'Anúncio do lançamento oficial do Growth Engine', 'planned', now() - interval '10 days'),
  ('aaaaaaaa-1111-1111-1111-111111111111', now() + interval '3 days', 'email', 'email', 'Sequência de boas-vindas para novos leads', 'planned', now() - interval '10 days')
on conflict do nothing;

insert into sales_metrics (company_id, date, leads_count, qualified_count, won_count, revenue, cac, ltv, created_at)
values
  (null, current_date - 1, 5, 3, 1, 897, 150, 897, now())
on conflict do nothing;
