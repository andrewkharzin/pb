-- ============================================================
-- Биллинг: лимиты плана и счётчики использования по организациям
-- ============================================================

create table billing.plan_limits (
  plan text not null
    check (plan in ('free', 'pro', 'team', 'enterprise')),
  metric text not null
    check (metric in ('ai_runs', 'ai_tokens', 'ai_cost_usd', 'storage_bytes')),
  monthly_limit numeric not null check (monthly_limit >= 0),
  primary key (plan, metric)
);

insert into billing.plan_limits (plan, metric, monthly_limit)
values
  ('free', 'ai_runs', 100),
  ('free', 'ai_tokens', 50000),
  ('free', 'ai_cost_usd', 1),
  ('free', 'storage_bytes', 104857600),
  ('pro', 'ai_runs', 2000),
  ('pro', 'ai_tokens', 2000000),
  ('pro', 'ai_cost_usd', 25),
  ('pro', 'storage_bytes', 2147483648),
  ('team', 'ai_runs', 10000),
  ('team', 'ai_tokens', 10000000),
  ('team', 'ai_cost_usd', 100),
  ('team', 'storage_bytes', 10737418240),
  ('enterprise', 'ai_runs', 1000000),
  ('enterprise', 'ai_tokens', 1000000000),
  ('enterprise', 'ai_cost_usd', 10000),
  ('enterprise', 'storage_bytes', 1099511627776)
on conflict (plan, metric) do nothing;

create table billing.usage_counters (
  org_id uuid not null references identity.organizations (id) on delete cascade,
  metric text not null
    check (metric in ('ai_runs', 'ai_tokens', 'ai_cost_usd', 'storage_bytes')),
  period_start date not null
    check (date_trunc('month', period_start)::date = period_start),
  quantity numeric not null default 0 check (quantity >= 0),
  cost_usd numeric(12, 4) not null default 0 check (cost_usd >= 0),
  updated_at timestamptz not null default now(),
  primary key (org_id, metric, period_start)
);

create trigger trg_usage_counters_touch
  before update on billing.usage_counters
  for each row execute function private.touch_updated_at();

alter table billing.plan_limits enable row level security;
alter table billing.usage_counters enable row level security;

create policy plan_limits_read
  on billing.plan_limits for select to authenticated
  using (true);

create policy usage_counters_select_member
  on billing.usage_counters for select to authenticated
  using (private.is_org_member(org_id));

revoke all on schema billing from public, anon;
grant usage on schema billing to authenticated, service_role;

revoke all on billing.plan_limits, billing.usage_counters
  from public, anon, authenticated;

grant select on billing.plan_limits to authenticated;
grant select on billing.usage_counters to authenticated;
grant all on billing.plan_limits, billing.usage_counters to service_role;
