-- ============================================================
-- Граф: узлы (nodes) и рёбра (edges)
-- ============================================================

create table public.nodes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  -- Номер внутри проекта: отображается как <project.key>-<number>, например BRAIN-123
  number bigint,
  type text not null check (type in (
    'task', 'bug', 'epic', 'story',
    'doc', 'commit', 'pull_request', 'merge_request',
    'branch', 'release', 'portfolio_page', 'note'
  )),
  -- Единственный способ задать иерархию: подзадача — это task с parent_id
  parent_id uuid references public.nodes(id) on delete set null,
  title text not null check (length(btrim(title)) > 0),
  content text,
  content_format text not null default 'markdown'
    check (content_format in ('markdown', 'docx', 'json')),
  status text,
  column_id uuid references public.columns(id) on delete set null,
  position numeric,
  priority smallint not null default 0 check (priority between 0 and 4),
  assignee_id uuid references public.profiles(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  -- halfvec: вдвое компактнее vector, пригоден для HNSW (pgvector 0.7+)
  embedding extensions.halfvec(1536),
  generated_by_ai boolean not null default false,
  ai_run_id uuid,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  search_tsv tsvector generated always as (
    to_tsvector(
      'simple',
      coalesce(title, '') || ' ' || coalesce(content, '')
    )
  ) stored,
  constraint nodes_task_number_required check (
    type not in ('task', 'bug', 'epic', 'story') or number is not null
  )
);

-- Номер задачи уникален в проекте и не переиспользуется даже после soft-delete
create unique index nodes_project_number_unique_idx
  on public.nodes (project_id, number)
  where number is not null;

create index nodes_project_type_idx
  on public.nodes (project_id, type)
  where deleted_at is null;

create index nodes_parent_idx
  on public.nodes (parent_id)
  where deleted_at is null;

create index nodes_column_position_idx
  on public.nodes (column_id, position)
  where deleted_at is null;

create index nodes_assignee_idx
  on public.nodes (assignee_id)
  where deleted_at is null;

create index nodes_search_tsv_idx on public.nodes using gin (search_tsv);
create index nodes_title_trgm_idx on public.nodes using gin (title extensions.gin_trgm_ops);
create index nodes_metadata_idx on public.nodes using gin (metadata jsonb_path_ops);

create index nodes_embedding_hnsw_idx
  on public.nodes
  using hnsw (embedding extensions.halfvec_cosine_ops)
  with (m = 16, ef_construction = 64);

create table public.edges (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.nodes(id) on delete cascade,
  target_id uuid not null references public.nodes(id) on delete cascade,
  relation text not null check (relation in (
    'blocks', 'relates_to',
    'implemented_by', 'documented_in', 'generated_from',
    'references', 'duplicates', 'caused_by'
  )),
  weight numeric not null default 1,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (source_id, target_id, relation),
  check (source_id <> target_id)
);

create index edges_source_relation_idx on public.edges (source_id, relation);
create index edges_target_relation_idx on public.edges (target_id, relation);

-- ------------------------------------------------------------
-- Автонумерация задач
-- ------------------------------------------------------------
create or replace function public.assign_node_number()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_next bigint;
begin
  if new.number is not null then
    return new;
  end if;

  if new.type in ('task', 'bug', 'epic', 'story') then
    update public.projects
       set task_counter = task_counter + 1
     where id = new.project_id
    returning task_counter into v_next;

    if v_next is null then
      raise exception 'Project % not found', new.project_id;
    end if;

    new.number := v_next;
  end if;

  return new;
end;
$$;

-- ------------------------------------------------------------
-- Валидация узла: родитель, колонка, статус
-- ------------------------------------------------------------
create or replace function public.validate_node()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parent_project uuid;
  v_column_status text;
  v_column_project uuid;
begin
  if tg_op = 'UPDATE' and new.project_id <> old.project_id then
    raise exception 'Cannot move node between projects';
  end if;

  -- Родитель должен быть в том же проекте, без циклов
  if new.parent_id is not null then
    if new.parent_id = new.id then
      raise exception 'Node cannot be its own parent';
    end if;

    select n.project_id into v_parent_project
    from public.nodes n
    where n.id = new.parent_id;

    if v_parent_project is null then
      raise exception 'Parent node % not found', new.parent_id;
    end if;

    if v_parent_project <> new.project_id then
      raise exception 'Parent node must belong to the same project';
    end if;

    if exists (
      with recursive ancestors(id) as (
        select new.parent_id
        union
        select n.parent_id
        from public.nodes n
        join ancestors a on n.id = a.id
        where n.parent_id is not null
      )
      select 1 from ancestors where id = new.id
    ) then
      raise exception 'Cycle detected in node hierarchy';
    end if;
  end if;

  -- Колонка должна принадлежать доске того же проекта; статус берём из неё
  if new.column_id is not null then
    select c.status_key, b.project_id
      into v_column_status, v_column_project
      from public.columns c
      join public.boards b on b.id = c.board_id
     where c.id = new.column_id;

    if v_column_project is null then
      raise exception 'Column % not found', new.column_id;
    end if;

    if v_column_project <> new.project_id then
      raise exception 'Column must belong to the same project as node';
    end if;

    new.status := v_column_status;
  end if;

  return new;
end;
$$;

create trigger trg_nodes_01_assign_number
  before insert or update on public.nodes
  for each row execute function public.assign_node_number();

create trigger trg_nodes_02_validate
  before insert or update on public.nodes
  for each row execute function public.validate_node();

create trigger trg_nodes_03_touch
  before update on public.nodes
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------------
-- Валидация рёбер: один проект, без циклов blocks
-- ------------------------------------------------------------
create or replace function public.validate_edge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source_project uuid;
  v_target_project uuid;
begin
  select n.project_id into v_source_project
  from public.nodes n
  where n.id = new.source_id;

  select n.project_id into v_target_project
  from public.nodes n
  where n.id = new.target_id;

  if v_source_project is null or v_target_project is null then
    raise exception 'Edge endpoints must exist';
  end if;

  if v_source_project <> v_target_project then
    raise exception 'Edge endpoints must belong to the same project';
  end if;

  if new.relation = 'blocks' and exists (
    with recursive chain(id) as (
      select new.target_id
      union
      select e.target_id
      from public.edges e
      join chain c on e.source_id = c.id
      where e.relation = 'blocks'
        and e.id <> new.id
    )
    select 1 from chain where id = new.source_id
  ) then
    raise exception 'Cycle detected in blocks graph';
  end if;

  return new;
end;
$$;

create trigger trg_edges_validate
  before insert or update on public.edges
  for each row execute function public.validate_edge();

-- ------------------------------------------------------------
-- Переименование статуса колонки обновляет статус её узлов
-- ------------------------------------------------------------
create or replace function public.sync_column_status_to_nodes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status_key is distinct from old.status_key then
    update public.nodes
       set status = new.status_key
     where column_id = new.id;
  end if;

  return new;
end;
$$;

create trigger trg_columns_sync_node_status
  after update of status_key on public.columns
  for each row execute function public.sync_column_status_to_nodes();
