-- JARVIS GROWTH ENGINE — SCHEMA GOVERNADO (integrado ao Jarvis Core)
-- Pré-requisito: migrations do Jarvis-labs/Core, incluindo organizations,
-- organization_members, is_org_member e agent_action_approvals.
-- organization_id é obrigatório em toda tabela de negócio. Filhos usam FK
-- composta com organization_id. agent_logs é por empresa. Sem nulo compartilhado.

create extension if not exists "pgcrypto";

create or replace function public.growth_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

alter table public.agent_action_approvals
  add constraint agent_action_approvals_id_org_unique unique (id, organization_id);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  objective text,
  channels text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','active','paused','completed')),
  start_date date,
  end_date date,
  budget numeric not null default 0 check (budget >= 0),
  external_account_organization_id uuid references public.organizations(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  check (external_account_organization_id is null or external_account_organization_id = organization_id)
);

create table public.content_calendar (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  campaign_id uuid not null,
  scheduled_date timestamptz not null,
  channel text not null,
  content_type text not null check (content_type in ('post','story','video','ad','email')),
  content_brief text,
  generated_content jsonb,
  status text not null default 'planned' check (status in ('planned','in_progress','published','scheduled','failed')),
  created_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (campaign_id, organization_id)
    references public.campaigns(id, organization_id) on delete cascade
);

create table public.content_assets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  content_calendar_id uuid not null,
  asset_type text check (asset_type in ('text','image','video')),
  asset_url text,
  asset_text text,
  created_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (content_calendar_id, organization_id)
    references public.content_calendar(id, organization_id) on delete cascade
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text,
  email text,
  phone text,
  source text check (source in ('form','whatsapp','instagram','facebook','referral','other')),
  consent_granted boolean not null default false,
  consent_source text,
  consent_captured_at timestamptz,
  consent_purpose text,
  opted_out_at timestamptz,
  score integer not null default 0 check (score between 0 and 100),
  score_tier text not null default 'cold' check (score_tier in ('cold','warm','hot')),
  pipeline_stage text not null default 'new' check (
    pipeline_stage in ('new','qualifying','qualified','demo','proposal','negotiation','won','lost')
  ),
  assigned_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  check (
    not consent_granted
    or (consent_source is not null and consent_captured_at is not null and consent_purpose is not null)
  )
);

create table public.lead_interactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null,
  channel text check (channel in ('email','whatsapp','call','system')),
  direction text check (direction in ('inbound','outbound')),
  message text,
  agent text,
  idempotency_key text,
  created_at timestamptz not null default now(),
  unique (id, organization_id),
  unique (organization_id, idempotency_key),
  foreign key (lead_id, organization_id)
    references public.leads(id, organization_id) on delete cascade
);

create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null,
  plan_name text,
  price numeric check (price is null or price >= 0),
  payment_link text,
  status text not null default 'draft' check (status in ('draft','sent','viewed','accepted','rejected','expired')),
  created_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (lead_id, organization_id)
    references public.leads(id, organization_id) on delete cascade
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  proposal_id uuid,
  lead_id uuid not null,
  amount numeric check (amount is null or amount >= 0),
  gateway text check (gateway in ('stripe','asaas','paypal')),
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (lead_id, organization_id)
    references public.leads(id, organization_id) on delete cascade,
  foreign key (proposal_id, organization_id)
    references public.proposals(id, organization_id) on delete set null
);

create table public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  agent_role text not null,
  task_type text not null,
  input jsonb,
  output jsonb,
  status text not null default 'queued' check (
    status in ('queued','running','completed','blocked','needs_human_approval','failed')
  ),
  risk text not null default 'medium' check (risk in ('low','medium','high','financial')),
  estimated_cost_cents integer not null default 0 check (estimated_cost_cents >= 0),
  actual_cost_cents integer check (actual_cost_cents is null or actual_cost_cents >= 0),
  idempotency_key text not null,
  requested_by uuid not null,
  approved_by uuid,
  approval_id uuid,
  attempts integer not null default 0 check (attempts >= 0),
  error text,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (id, organization_id),
  unique (organization_id, idempotency_key),
  check (approved_by is null or approved_by <> requested_by),
  foreign key (approval_id, organization_id)
    references public.agent_action_approvals(id, organization_id) on delete set null
);

create table public.agent_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  task_id uuid,
  agent_role text not null,
  event text not null,
  cost_cents integer not null default 0 check (cost_cents >= 0),
  idempotency_key text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (task_id, organization_id)
    references public.agent_tasks(id, organization_id) on delete cascade
);

create table public.campaign_metrics (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  campaign_id uuid not null,
  date date not null,
  impressions bigint not null default 0 check (impressions >= 0),
  clicks bigint not null default 0 check (clicks >= 0),
  leads_generated bigint not null default 0 check (leads_generated >= 0),
  spend numeric not null default 0 check (spend >= 0),
  created_at timestamptz not null default now(),
  unique (id, organization_id),
  unique (organization_id, campaign_id, date),
  foreign key (campaign_id, organization_id)
    references public.campaigns(id, organization_id) on delete cascade
);

create table public.sales_metrics (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  date date not null,
  leads_count bigint not null default 0 check (leads_count >= 0),
  qualified_count bigint not null default 0 check (qualified_count >= 0),
  won_count bigint not null default 0 check (won_count >= 0),
  revenue numeric not null default 0 check (revenue >= 0),
  cac numeric check (cac is null or cac >= 0),
  ltv numeric check (ltv is null or ltv >= 0),
  created_at timestamptz not null default now(),
  unique (id, organization_id),
  unique (organization_id, date)
);

create index campaigns_org_idx on public.campaigns(organization_id);
create index leads_org_stage_idx on public.leads(organization_id, pipeline_stage);
create index agent_tasks_org_status_idx on public.agent_tasks(organization_id, status, created_at);
create index agent_logs_org_created_idx on public.agent_logs(organization_id, created_at desc);
create index campaign_metrics_org_date_idx on public.campaign_metrics(organization_id, date);
create index sales_metrics_org_date_idx on public.sales_metrics(organization_id, date);

alter table public.campaigns enable row level security;
alter table public.campaigns force row level security;
alter table public.content_calendar enable row level security;
alter table public.content_calendar force row level security;
alter table public.content_assets enable row level security;
alter table public.content_assets force row level security;
alter table public.leads enable row level security;
alter table public.leads force row level security;
alter table public.lead_interactions enable row level security;
alter table public.lead_interactions force row level security;
alter table public.proposals enable row level security;
alter table public.proposals force row level security;
alter table public.payments enable row level security;
alter table public.payments force row level security;
alter table public.agent_tasks enable row level security;
alter table public.agent_tasks force row level security;
alter table public.agent_logs enable row level security;
alter table public.agent_logs force row level security;
alter table public.campaign_metrics enable row level security;
alter table public.campaign_metrics force row level security;
alter table public.sales_metrics enable row level security;
alter table public.sales_metrics force row level security;

revoke all on table public.campaigns from public, anon;
revoke all on table public.content_calendar from public, anon;
revoke all on table public.content_assets from public, anon;
revoke all on table public.leads from public, anon;
revoke all on table public.lead_interactions from public, anon;
revoke all on table public.proposals from public, anon;
revoke all on table public.payments from public, anon;
revoke all on table public.agent_tasks from public, anon;
revoke all on table public.agent_logs from public, anon;
revoke all on table public.campaign_metrics from public, anon;
revoke all on table public.sales_metrics from public, anon;

grant select, insert, update, delete on table public.campaigns to authenticated;
grant select, insert, update, delete on table public.content_calendar to authenticated;
grant select, insert, update, delete on table public.content_assets to authenticated;
grant select, insert, update, delete on table public.leads to authenticated;
grant select, insert, update, delete on table public.lead_interactions to authenticated;
grant select, insert, update, delete on table public.proposals to authenticated;
grant select, insert, update, delete on table public.payments to authenticated;
grant select, insert, update on table public.agent_tasks to authenticated;
grant select, insert on table public.agent_logs to authenticated;
grant select, insert, update, delete on table public.campaign_metrics to authenticated;
grant select, insert, update, delete on table public.sales_metrics to authenticated;

create policy campaigns_member on public.campaigns
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));
create policy content_calendar_member on public.content_calendar
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));
create policy content_assets_member on public.content_assets
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));
create policy leads_member on public.leads
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));
create policy lead_interactions_member on public.lead_interactions
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));
create policy proposals_member on public.proposals
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));
create policy payments_member on public.payments
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));
create policy agent_tasks_member on public.agent_tasks
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));
create policy agent_logs_select_member on public.agent_logs
  for select to authenticated
  using (public.is_org_member(organization_id));
create policy agent_logs_insert_member on public.agent_logs
  for insert to authenticated
  with check (public.is_org_member(organization_id));
create policy campaign_metrics_member on public.campaign_metrics
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));
create policy sales_metrics_member on public.sales_metrics
  for all to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create trigger campaigns_updated_at before update on public.campaigns
  for each row execute function public.growth_set_updated_at();
create trigger leads_updated_at before update on public.leads
  for each row execute function public.growth_set_updated_at();
