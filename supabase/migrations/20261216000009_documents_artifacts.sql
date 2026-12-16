-- ============================================================
-- Документы, версии и артефакты (docx/pdf/изображения/экспорты)
-- ============================================================

create table public.document_revisions (
  id uuid primary key default gen_random_uuid(),
  node_id uuid not null references public.nodes(id) on delete cascade,
  -- Если не указана — триггер назначает следующую ревизию узла
  revision int not null check (revision > 0),
  content text not null,
  content_format text not null
    check (content_format in ('markdown', 'docx', 'json')),
  author_id uuid references public.profiles(id) on delete set null,
  change_summary text,
  generated_by_ai boolean not null default false,
  ai_run_id uuid references public.ai_runs(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (node_id, revision)
);

create index document_revisions_node_idx
  on public.document_revisions (node_id, revision desc);

create index document_revisions_ai_run_idx
  on public.document_revisions (ai_run_id)
  where ai_run_id is not null;

create or replace function public.assign_document_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_next int;
begin
  if new.revision is null then
    -- Сериализуем назначение ревизии для одного узла
    perform pg_advisory_xact_lock(
      hashtextextended(new.node_id::text, 0)
    );

    select coalesce(max(revision), 0) + 1
      into v_next
      from public.document_revisions
     where node_id = new.node_id;

    new.revision := v_next;
  end if;

  return new;
end;
$$;

-- revision объявлен NOT NULL, но BEFORE-триггер успевает его назначить
create trigger trg_document_revisions_assign
  before insert on public.document_revisions
  for each row execute function public.assign_document_revision();

create table public.artifacts (
  id uuid primary key default gen_random_uuid(),
  node_id uuid references public.nodes(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  kind text not null check (kind in (
    'docx', 'pdf', 'image', 'export', 'portfolio_bundle'
  )),
  storage_bucket text not null default 'project-artifacts',
  storage_path text not null,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  checksum text,
  generated_by_ai boolean not null default false,
  ai_run_id uuid references public.ai_runs(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (storage_bucket, storage_path)
);

create index artifacts_node_idx on public.artifacts (node_id);
create index artifacts_project_kind_idx on public.artifacts (project_id, kind);
create index artifacts_ai_run_idx
  on public.artifacts (ai_run_id)
  where ai_run_id is not null;

create or replace function public.validate_artifact()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_node_project uuid;
begin
  if new.node_id is not null then
    select n.project_id into v_node_project
    from public.nodes n
    where n.id = new.node_id;

    if v_node_project is null then
      raise exception 'Node % not found', new.node_id;
    end if;

    if v_node_project <> new.project_id then
      raise exception 'Artifact node must belong to the same project';
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_artifacts_validate
  before insert or update on public.artifacts
  for each row execute function public.validate_artifact();

-- ------------------------------------------------------------
-- RLS
-- ------------------------------------------------------------
alter table public.document_revisions enable row level security;
alter table public.artifacts enable row level security;

create policy document_revisions_select_member
  on public.document_revisions for select
  to authenticated
  using (
    private.has_project_access(
      private.node_project_id(node_id)
    )
  );

create policy document_revisions_insert_writer
  on public.document_revisions for insert
  to authenticated
  with check (
    private.can_write_project(
      private.node_project_id(node_id)
    )
  );

create policy document_revisions_update_writer
  on public.document_revisions for update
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

create policy document_revisions_delete_writer
  on public.document_revisions for delete
  to authenticated
  using (
    private.can_write_project(
      private.node_project_id(node_id)
    )
  );

create policy artifacts_select_member
  on public.artifacts for select
  to authenticated
  using (private.has_project_access(project_id));

create policy artifacts_insert_writer
  on public.artifacts for insert
  to authenticated
  with check (private.can_write_project(project_id));

create policy artifacts_update_writer
  on public.artifacts for update
  to authenticated
  using (private.can_write_project(project_id))
  with check (private.can_write_project(project_id));

create policy artifacts_delete_writer
  on public.artifacts for delete
  to authenticated
  using (private.can_write_project(project_id));

-- ------------------------------------------------------------
-- Гранты
-- ------------------------------------------------------------
grant select, insert, update, delete on public.document_revisions to authenticated;
grant select, insert, update, delete on public.artifacts to authenticated;

grant all on public.document_revisions to service_role;
grant all on public.artifacts to service_role;
