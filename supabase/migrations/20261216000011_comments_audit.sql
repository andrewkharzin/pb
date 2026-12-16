-- ============================================================
-- Комментарии и аудит
-- ============================================================

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  node_id uuid not null references public.nodes(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  body text not null check (length(btrim(body)) > 0),
  mentions uuid[] not null default '{}'::uuid[],
  generated_by_ai boolean not null default false,
  ai_run_id uuid references public.ai_runs(id) on delete set null,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz
);

create index comments_node_idx on public.comments (node_id, created_at);
create index comments_mentions_idx on public.comments using gin (mentions);
create index comments_ai_run_idx
  on public.comments (ai_run_id)
  where ai_run_id is not null;

-- Аудит действий; append-only для клиентов, пишется сервером/триггерами
create table public.audit_log (
  id bigserial primary key,
  org_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null check (length(btrim(action)) > 0),
  entity_type text,
  entity_id uuid,
  diff jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_project_idx on public.audit_log (project_id, created_at desc);
create index audit_log_org_idx on public.audit_log (org_id, created_at desc);
create index audit_log_actor_idx on public.audit_log (actor_id, created_at desc);

-- ------------------------------------------------------------
-- RLS
-- ------------------------------------------------------------
alter table public.comments enable row level security;
alter table public.audit_log enable row level security;

create policy comments_select_member
  on public.comments for select
  to authenticated
  using (
    private.has_project_access(
      private.node_project_id(node_id)
    )
  );

create policy comments_insert_writer
  on public.comments for insert
  to authenticated
  with check (
    private.can_write_project(
      private.node_project_id(node_id)
    )
  );

create policy comments_update_writer
  on public.comments for update
  to authenticated
  using (
    private.can_write_project(
      private.node_project_id(node_id)
    )
  )
  with check (
    private.can_write_project(
      private.node_project_id(node_id)
    )
  );

create policy comments_delete_writer
  on public.comments for delete
  to authenticated
  using (
    private.can_write_project(
      private.node_project_id(node_id)
    )
  );

-- Аудит читают участники организации; запись только service_role/триггеры
create policy audit_log_select_member
  on public.audit_log for select
  to authenticated
  using (private.is_org_member(org_id));

-- ------------------------------------------------------------
-- Гранты
-- ------------------------------------------------------------
grant select, insert, update, delete on public.comments to authenticated;
grant select on public.audit_log to authenticated;

grant all on public.comments to service_role;
grant all on public.audit_log to service_role;
grant usage, select on sequence public.audit_log_id_seq to service_role;
