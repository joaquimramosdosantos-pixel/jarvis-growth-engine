-- ============================================================
-- JARVIS GROWTH ENGINE — SUPABASE SCHEMA
-- ============================================================

create extension if not exists "uuid-ossp";

-- 1. EMPRESAS & USUÁRIOS
create table companies (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  product_name text,
  product_description text,
  target_audience text,
  target_audience_description text,
  main_offer text,
  monthly_budget numeric default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  company_id uuid references companies(id) on delete set null,
  email text not null,
  full_name text,
  role text default 'member' check (role in ('owner','admin','member')),
  created_at timestamptz default now()
);

-- 2. CAMPANHAS & CONTEÚDO
create table campaigns (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid references companies(id) on delete cascade,
  name text not null,
  objective text,
  channels text[] default '{}',
  status text default 'draft' check (status in ('draft','active','paused','completed')),
  start_date date,
  end_date date,
  budget numeric default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table content_calendar (
  id uuid primary key default uuid_generate_v4(),
  campaign_id uuid references campaigns(id) on delete cascade,
  scheduled_date timestamptz not null,
  channel text not null,
  content_type text not null check (content_type in ('post','story','video','ad','email')),
  content_brief text,
  generated_content jsonb,
  status text default 'planned' check (status in ('planned','in_progress','published','scheduled','failed')),
  created_at timestamptz default now()
);

create table content_assets (
  id uuid primary key default uuid_generate_v4(),
  content_calendar_id uuid references content_calendar(id) on delete cascade,
  asset_type text check (asset_type in ('text','image','video')),
  asset_url text,
  asset_text text,
  created_at timestamptz default now()
);

-- 3. LEADS & CRM
create table leads (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid references companies(id) on delete cascade,
  name text,
  email text,
  phone text,
  source text check (source in ('form','whatsapp','instagram','facebook','referral','other')),
  score int default 0,
  score_tier text default 'cold' check (score_tier in ('cold','warm','hot')),
  pipeline_stage text default 'new' check (
    pipeline_stage in ('new','qualifying','qualified','demo','proposal','negotiation','won','lost')
  ),
  assigned_agent text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table lead_interactions (
  id uuid primary key default uuid_generate_v4(),
  lead_id uuid references leads(id) on delete cascade,
  channel text check (channel in ('email','whatsapp','call','system')),
  direction text check (direction in ('inbound','outbound')),
  message text,
  agent text,
  created_at timestamptz default now()
);

-- 4. VENDAS
create table proposals (
  id uuid primary key default uuid_generate_v4(),
  lead_id uuid references leads(id) on delete cascade,
  plan_name text,
  price numeric,
  payment_link text,
  status text default 'sent' check (status in ('draft','sent','viewed','accepted','rejected','expired')),
  created_at timestamptz default now()
);

create table payments (
  id uuid primary key default uuid_generate_v4(),
  proposal_id uuid references proposals(id) on delete set null,
  lead_id uuid references leads(id) on delete cascade,
  amount numeric,
  gateway text check (gateway in ('stripe','asaas','paypal')),
  status text default 'pending' check (status in ('pending','paid','failed','refunded')),
  paid_at timestamptz,
  created_at timestamptz default now()
);

-- 5. AGENTES IA
create table agent_tasks (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid references companies(id) on delete cascade,
  agent_role text not null,
  task_type text not null,
  input jsonb,
  output jsonb,
  status text default 'pending' check (status in ('pending','processing','completed','failed')),
  error text,
  created_at timestamptz default now(),
  completed_at timestamptz
);

create table agent_logs (
  id uuid primary key default uuid_generate_v4(),
  agent_role text not null,
  event text not null,
  metadata jsonb,
  created_at timestamptz default now()
);

-- 6. MÉTRICAS
create table campaign_metrics (
  id uuid primary key default uuid_generate_v4(),
  campaign_id uuid references campaigns(id) on delete cascade,
  date date not null,
  impressions int default 0,
  clicks int default 0,
  leads_generated int default 0,
  spend numeric default 0,
  created_at timestamptz default now()
);

create table sales_metrics (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid references companies(id) on delete cascade,
  date date not null,
  leads_count int default 0,
  qualified_count int default 0,
  won_count int default 0,
  revenue numeric default 0,
  cac numeric,
  ltv numeric,
  created_at timestamptz default now()
);

-- TRIGGERS
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger companies_updated_at before update on companies
  for each row execute procedure set_updated_at();
create trigger campaigns_updated_at before update on campaigns
  for each row execute procedure set_updated_at();
create trigger leads_updated_at before update on leads
  for each row execute procedure set_updated_at();

-- RLS
alter table companies enable row level security;
alter table profiles enable row level security;
alter table campaigns enable row level security;
alter table content_calendar enable row level security;
alter table content_assets enable row level security;
alter table leads enable row level security;
alter table lead_interactions enable row level security;
alter table proposals enable row level security;
alter table payments enable row level security;
alter table agent_tasks enable row level security;
alter table agent_logs enable row level security;
alter table campaign_metrics enable row level security;
alter table sales_metrics enable row level security;

create policy "profiles_select_own" on profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on profiles for update using (auth.uid() = id);

create policy "companies_select_own" on companies for select using (
  id in (select company_id from profiles where id = auth.uid())
);
create policy "companies_update_own" on companies for update using (
  id in (select company_id from profiles where id = auth.uid())
);
create policy "companies_insert_own" on companies for insert with check (true);

create policy "campaigns_by_company" on campaigns for all using (
  company_id in (select company_id from profiles where id = auth.uid())
);
create policy "leads_by_company" on leads for all using (
  company_id in (select company_id from profiles where id = auth.uid())
);
create policy "agent_tasks_by_company" on agent_tasks for all using (
  company_id in (select company_id from profiles where id = auth.uid())
);
create policy "sales_metrics_by_company" on sales_metrics for all using (
  company_id in (select company_id from profiles where id = auth.uid())
);

create policy "content_calendar_by_campaign" on content_calendar for all using (
  campaign_id in (
    select id from campaigns where company_id in (
      select company_id from profiles where id = auth.uid()
    )
  )
);
create policy "content_assets_by_calendar" on content_assets for all using (
  content_calendar_id in (
    select id from content_calendar where campaign_id in (
      select id from campaigns where company_id in (
        select company_id from profiles where id = auth.uid()
      )
    )
  )
);
create policy "lead_interactions_by_lead" on lead_interactions for all using (
  lead_id in (
    select id from leads where company_id in (
      select company_id from profiles where id = auth.uid()
    )
  )
);
create policy "proposals_by_lead" on proposals for all using (
  lead_id in (
    select id from leads where company_id in (
      select company_id from profiles where id = auth.uid()
    )
  )
);
create policy "payments_by_lead" on payments for all using (
  lead_id in (
    select id from leads where company_id in (
      select company_id from profiles where id = auth.uid()
    )
  )
);
create policy "campaign_metrics_by_campaign" on campaign_metrics for all using (
  campaign_id in (
    select id from campaigns where company_id in (
      select company_id from profiles where id = auth.uid()
    )
  )
);
create policy "agent_logs_read_authenticated" on agent_logs for select using (auth.role() = 'authenticated');

-- ÍNDICES
create index idx_leads_company on leads(company_id);
create index idx_leads_pipeline_stage on leads(pipeline_stage);
create index idx_leads_score_tier on leads(score_tier);
create index idx_campaigns_company on campaigns(company_id);
create index idx_content_calendar_campaign on content_calendar(campaign_id);
create index idx_content_calendar_date on content_calendar(scheduled_date);
create index idx_agent_tasks_company on agent_tasks(company_id);
create index idx_agent_tasks_status on agent_tasks(status);
create index idx_sales_metrics_company_date on sales_metrics(company_id, date);
create index idx_campaign_metrics_campaign_date on campaign_metrics(campaign_id, date);
