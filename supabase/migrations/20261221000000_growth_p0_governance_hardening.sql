-- P0 hardening for existing Growth Engine databases.
-- Run only in staging first, after backup and dry-run. This migration refuses
-- to guess an organization for orphan/shared rows: resolve them explicitly
-- before applying. It never makes null-organization rows visible to everyone.

begin;

alter table public.agent_action_approvals
  add constraint agent_action_approvals_id_org_unique unique (id, organization_id);

alter table public.campaigns
  add column if not exists external_account_organization_id uuid references public.organizations(id);
alter table public.leads
  add column if not exists consent_granted boolean not null default false,
  add column if not exists consent_source text,
  add column if not exists consent_captured_at timestamptz,
  add column if not exists consent_purpose text,
  add column if not exists opted_out_at timestamptz;
alter table public.content_calendar add column if not exists organization_id uuid;
alter table public.content_assets add column if not exists organization_id uuid;
alter table public.lead_interactions
  add column if not exists organization_id uuid,
  add column if not exists idempotency_key text;
alter table public.proposals add column if not exists organization_id uuid;
alter table public.payments add column if not exists organization_id uuid;
alter table public.campaign_metrics add column if not exists organization_id uuid;
alter table public.agent_logs
  add column if not exists organization_id uuid,
  add column if not exists task_id uuid,
  add column if not exists cost_cents integer not null default 0,
  add column if not exists idempotency_key text;
alter table public.agent_tasks
  add column if not exists risk text not null default 'medium',
  add column if not exists estimated_cost_cents integer not null default 0,
  add column if not exists actual_cost_cents integer,
  add column if not exists idempotency_key text,
  add column if not exists requested_by uuid,
  add column if not exists approved_by uuid,
  add column if not exists approval_id uuid,
  add column if not exists attempts integer not null default 0;

update public.content_calendar child
set organization_id = parent.organization_id
from public.campaigns parent
where child.campaign_id = parent.id and child.organization_id is null;
update public.content_assets child
set organization_id = parent.organization_id
from public.content_calendar parent
where child.content_calendar_id = parent.id and child.organization_id is null;
update public.lead_interactions child
set organization_id = parent.organization_id
from public.leads parent
where child.lead_id = parent.id and child.organization_id is null;
update public.proposals child
set organization_id = parent.organization_id
from public.leads parent
where child.lead_id = parent.id and child.organization_id is null;
update public.payments child
set organization_id = parent.organization_id
from public.leads parent
where child.lead_id = parent.id and child.organization_id is null;
update public.campaign_metrics child
set organization_id = parent.organization_id
from public.campaigns parent
where child.campaign_id = parent.id and child.organization_id is null;
update public.agent_tasks
set idempotency_key = 'legacy-task-' || id::text
where idempotency_key is null;
update public.agent_logs
set idempotency_key = 'legacy-log-' || id::text
where idempotency_key is null;

do $$
begin
  if exists (select 1 from public.campaigns where organization_id is null)
     or exists (select 1 from public.leads where organization_id is null)
     or exists (select 1 from public.agent_tasks where organization_id is null)
     or exists (select 1 from public.sales_metrics where organization_id is null)
     or exists (select 1 from public.content_calendar where organization_id is null)
     or exists (select 1 from public.content_assets where organization_id is null)
     or exists (select 1 from public.lead_interactions where organization_id is null)
     or exists (select 1 from public.proposals where organization_id is null)
     or exists (select 1 from public.payments where organization_id is null)
     or exists (select 1 from public.campaign_metrics where organization_id is null)
     or exists (select 1 from public.agent_logs where organization_id is null) then
    raise exception 'Growth P0: resolve organization_id null rows explicitly in staging before hardening';
  end if;
  if exists (select 1 from public.agent_tasks where requested_by is null) then
    raise exception 'Growth P0: resolve agent_tasks.requested_by null rows explicitly in staging';
  end if;
end;
$$;

alter table public.campaigns alter column organization_id set not null;
alter table public.leads alter column organization_id set not null;
alter table public.agent_tasks alter column organization_id set not null;
alter table public.sales_metrics alter column organization_id set not null;
alter table public.content_calendar alter column organization_id set not null;
alter table public.content_assets alter column organization_id set not null;
alter table public.lead_interactions alter column organization_id set not null;
alter table public.proposals alter column organization_id set not null;
alter table public.payments alter column organization_id set not null;
alter table public.campaign_metrics alter column organization_id set not null;
alter table public.agent_logs alter column organization_id set not null;
alter table public.agent_tasks alter column idempotency_key set not null;
alter table public.agent_tasks alter column requested_by set not null;
alter table public.agent_logs alter column idempotency_key set not null;

alter table public.campaigns add constraint campaigns_id_org_unique unique (id, organization_id);
alter table public.content_calendar add constraint content_calendar_id_org_unique unique (id, organization_id);
alter table public.content_assets add constraint content_assets_id_org_unique unique (id, organization_id);
alter table public.leads add constraint leads_id_org_unique unique (id, organization_id);
alter table public.lead_interactions add constraint lead_interactions_id_org_unique unique (id, organization_id);
alter table public.proposals add constraint proposals_id_org_unique unique (id, organization_id);
alter table public.payments add constraint payments_id_org_unique unique (id, organization_id);
alter table public.agent_tasks add constraint agent_tasks_id_org_unique unique (id, organization_id);
alter table public.agent_tasks add constraint agent_tasks_org_idempotency_unique unique (organization_id, idempotency_key);
alter table public.agent_logs add constraint agent_logs_id_org_unique unique (id, organization_id);
alter table public.campaign_metrics add constraint campaign_metrics_id_org_unique unique (id, organization_id);
alter table public.sales_metrics add constraint sales_metrics_id_org_unique unique (id, organization_id);
alter table public.lead_interactions add constraint lead_interactions_org_idempotency_unique unique (organization_id, idempotency_key);

alter table public.content_calendar
  add constraint content_calendar_org_fk foreign key (organization_id) references public.organizations(id) on delete cascade,
  add constraint content_calendar_campaign_org_fk foreign key (campaign_id, organization_id) references public.campaigns(id, organization_id) on delete cascade;
alter table public.content_assets
  add constraint content_assets_org_fk foreign key (organization_id) references public.organizations(id) on delete cascade,
  add constraint content_assets_calendar_org_fk foreign key (content_calendar_id, organization_id) references public.content_calendar(id, organization_id) on delete cascade;
alter table public.lead_interactions
  add constraint lead_interactions_org_fk foreign key (organization_id) references public.organizations(id) on delete cascade,
  add constraint lead_interactions_lead_org_fk foreign key (lead_id, organization_id) references public.leads(id, organization_id) on delete cascade;
alter table public.proposals
  add constraint proposals_org_fk foreign key (organization_id) references public.organizations(id) on delete cascade,
  add constraint proposals_lead_org_fk foreign key (lead_id, organization_id) references public.leads(id, organization_id) on delete cascade;
alter table public.payments
  add constraint payments_org_fk foreign key (organization_id) references public.organizations(id) on delete cascade,
  add constraint payments_lead_org_fk foreign key (lead_id, organization_id) references public.leads(id, organization_id) on delete cascade,
  add constraint payments_proposal_org_fk foreign key (proposal_id, organization_id) references public.proposals(id, organization_id) on delete set null;
alter table public.campaign_metrics
  add constraint campaign_metrics_org_fk foreign key (organization_id) references public.organizations(id) on delete cascade,
  add constraint campaign_metrics_campaign_org_fk foreign key (campaign_id, organization_id) references public.campaigns(id, organization_id) on delete cascade;
alter table public.agent_logs
  add constraint agent_logs_org_fk foreign key (organization_id) references public.organizations(id) on delete cascade,
  add constraint agent_logs_task_org_fk foreign key (task_id, organization_id) references public.agent_tasks(id, organization_id) on delete cascade;
alter table public.agent_tasks
  add constraint agent_tasks_approval_org_fk foreign key (approval_id, organization_id) references public.agent_action_approvals(id, organization_id) on delete set null,
  add constraint agent_tasks_risk_check check (risk in ('low','medium','high','financial')),
  add constraint agent_tasks_cost_check check (estimated_cost_cents >= 0 and (actual_cost_cents is null or actual_cost_cents >= 0)),
  add constraint agent_tasks_approver_check check (approved_by is null or approved_by <> requested_by);
alter table public.leads
  add constraint leads_consent_proof_check check (
    not consent_granted or (consent_source is not null and consent_captured_at is not null and consent_purpose is not null)
  );
alter table public.campaigns
  add constraint campaigns_external_account_org_check check (
    external_account_organization_id is null or external_account_organization_id = organization_id
  );

drop policy if exists campaigns_by_org on public.campaigns;
drop policy if exists leads_by_org on public.leads;
drop policy if exists agent_tasks_by_org on public.agent_tasks;
drop policy if exists sales_metrics_by_org on public.sales_metrics;
drop policy if exists content_calendar_by_campaign on public.content_calendar;
drop policy if exists content_assets_by_calendar on public.content_assets;
drop policy if exists lead_interactions_by_lead on public.lead_interactions;
drop policy if exists proposals_by_lead on public.proposals;
drop policy if exists payments_by_lead on public.payments;
drop policy if exists campaign_metrics_by_campaign on public.campaign_metrics;
drop policy if exists agent_logs_read_authenticated on public.agent_logs;

alter table public.campaigns force row level security;
alter table public.content_calendar force row level security;
alter table public.content_assets force row level security;
alter table public.leads force row level security;
alter table public.lead_interactions force row level security;
alter table public.proposals force row level security;
alter table public.payments force row level security;
alter table public.agent_tasks force row level security;
alter table public.agent_logs force row level security;
alter table public.campaign_metrics force row level security;
alter table public.sales_metrics force row level security;

revoke all on table public.campaigns, public.content_calendar, public.content_assets,
  public.leads, public.lead_interactions, public.proposals, public.payments,
  public.agent_tasks, public.agent_logs, public.campaign_metrics, public.sales_metrics
  from public, anon;
grant select, insert, update, delete on table public.campaigns, public.content_calendar,
  public.content_assets, public.leads, public.lead_interactions, public.proposals,
  public.payments, public.campaign_metrics, public.sales_metrics to authenticated;
grant select, insert, update on table public.agent_tasks to authenticated;
grant select, insert on table public.agent_logs to authenticated;

create policy campaigns_member on public.campaigns for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy content_calendar_member on public.content_calendar for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy content_assets_member on public.content_assets for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy leads_member on public.leads for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy lead_interactions_member on public.lead_interactions for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy proposals_member on public.proposals for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy payments_member on public.payments for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy agent_tasks_member on public.agent_tasks for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy agent_logs_select_member on public.agent_logs for select to authenticated
  using (public.is_org_member(organization_id));
create policy agent_logs_insert_member on public.agent_logs for insert to authenticated
  with check (public.is_org_member(organization_id));
create policy campaign_metrics_member on public.campaign_metrics for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy sales_metrics_member on public.sales_metrics for all to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));

commit;
