-- ============================================================
-- AI: аудит прогонов, библиотека промптов
-- ============================================================

create table public.ai_runs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  -- Ссылка на pgflow.runs.run_id (схема pgflow управляется отдельно)
  pgflow_run_id uuid,
  kind text not null check (kind in (
    'generate_task', 'generate_subtasks', 'generate_docs',
    'generate_changelog', 'generate_portfolio', 'review_mr',
    'suggest_blockers', 'summarize_thread', 'embed_nodes'
  )),
  model text not null,
  -- Подграф-контекст: id узлов/рёбер, промпт-метаданные
  input_context jsonb not null default '{}'::jsonb,
  output jsonb,
  tokens_in int check (tokens_in is null or tokens_in >= 0),
  tokens_out int check (tokens_out is null or tokens_out >= 0),
  cost_usd numeric(10, 4) check (cost_usd is null or cost_usd >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'running', 'succeeded', 'failed', 'cancelled')),
  error text,
  started_by uuid references public.profiles(id) on delete set null,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create index ai_runs_project_kind_idx
  on public.ai_runs (project_id, kind, started_at desc);

create index ai_runs_pgflow_run_idx
  on public.ai_runs (pgflow_run_id)
  where pgflow_run_id is not null;

create table public.prompt_templates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  kind text not null check (kind in (
    'generate_task', 'generate_subtasks', 'generate_docs',
    'generate_changelog', 'generate_portfolio', 'review_mr',
    'suggest_blockers', 'summarize_thread', 'embed_nodes'
  )),
  template text not null check (length(btrim(template)) > 0),
  variables jsonb not null default '[]'::jsonb
    check (jsonb_typeof(variables) = 'array'),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, name)
);

create index prompt_templates_org_kind_idx
  on public.prompt_templates (org_id, kind);

create trigger trg_prompt_templates_touch
  before update on public.prompt_templates
  for each row execute function public.touch_updated_at();

-- Теперь nodes.ai_run_id получает внешний ключ
alter table public.nodes
  add constraint nodes_ai_run_id_fkey
  foreign key (ai_run_id) references public.ai_runs(id) on delete set null;

create index nodes_ai_run_idx
  on public.nodes (ai_run_id)
  where ai_run_id is not null;

-- ------------------------------------------------------------
-- RLS
-- ------------------------------------------------------------
alter table public.ai_runs enable row level security;
alter table public.prompt_templates enable row level security;

-- Прогоны создаёт и обновляет только сервер (service_role / pgflow)
create policy ai_runs_select_member
  on public.ai_runs for select
  to authenticated
  using (private.has_project_access(project_id));

create policy prompt_templates_select_member
  on public.prompt_templates for select
  to authenticated
  using (private.is_org_member(org_id));

create policy prompt_templates_insert_writer
  on public.prompt_templates for insert
  to authenticated
  with check (
    private.has_org_role(org_id, array['owner', 'admin', 'member'])
  );

create policy prompt_templates_update_writer
  on public.prompt_templates for update
  to authenticated
  using (
    private.has_org_role(org_id, array['owner', 'admin', 'member'])
  )
  with check (
    private.has_org_role(org_id, array['owner', 'admin', 'member'])
  );

create policy prompt_templates_delete_writer
  on public.prompt_templates for delete
  to authenticated
  using (
    private.has_org_role(org_id, array['owner', 'admin', 'member'])
  );

-- ------------------------------------------------------------
-- Гранты
-- ------------------------------------------------------------
grant select on public.ai_runs to authenticated;
grant select, insert, update, delete on public.prompt_templates to authenticated;

grant all on public.ai_runs to service_role;
grant all on public.prompt_templates to service_role;
