-- ============================================================
-- Multi-schema layout
--   identity  — профили, организации, участники
--   workspace — проекты, доски, колонки
--   graph     — узлы и рёбра
--   collab    — комментарии, ревизии документов, артефакты
--   ai        — AI-прогоны, промпты, агенты, анализ
--   git       — интеграции, git-ссылки, доставки вебхуков
--   portfolio — портфолио
--   audit     — журнал аудита
--   billing   — лимиты и счётчики использования
-- public остаётся только API-слоем (RPC), private — внутренними хелперами.
-- ============================================================

create schema if not exists identity;
create schema if not exists workspace;
create schema if not exists graph;
create schema if not exists collab;
create schema if not exists ai;
create schema if not exists git;
create schema if not exists portfolio;
create schema if not exists audit;
create schema if not exists billing;

-- ------------------------------------------------------------
-- Перенос таблиц (индексы, последовательности и FK переезжают вместе)
-- ------------------------------------------------------------
alter table public.profiles set schema identity;
alter table public.organizations set schema identity;
alter table public.org_members set schema identity;

alter table public.projects set schema workspace;
alter table public.boards set schema workspace;
alter table public.columns set schema workspace;

alter table public.nodes set schema graph;
alter table public.edges set schema graph;

alter table public.comments set schema collab;
alter table public.document_revisions set schema collab;
alter table public.artifacts set schema collab;

alter table public.ai_runs set schema ai;
alter table public.prompt_templates set schema ai;
alter table public.agent_configs set schema ai;
alter table public.agent_actions set schema ai;
alter table public.analysis_findings set schema ai;
alter table public.dependency_entries set schema ai;

alter table public.integrations set schema git;
alter table public.git_links set schema git;
alter table public.git_webhook_deliveries set schema git;

alter table public.portfolio_pages set schema portfolio;
alter table public.portfolio_blocks set schema portfolio;

alter table public.audit_log set schema audit;

-- ------------------------------------------------------------
-- Триггерные функции переезжают в private (не торчат из public как RPC)
-- ------------------------------------------------------------
alter function public.touch_updated_at() set schema private;
alter function public.handle_new_user() set schema private;
alter function public.add_org_owner_member() set schema private;
alter function public.assign_node_number() set schema private;
alter function public.validate_node() set schema private;
alter function public.validate_edge() set schema private;
alter function public.sync_column_status_to_nodes() set schema private;
alter function public.validate_git_link() set schema private;
alter function public.assign_document_revision() set schema private;
alter function public.validate_artifact() set schema private;
alter function public.handle_portfolio_publish() set schema private;

-- ------------------------------------------------------------
-- Пересоздаём функции с новыми именами схем
-- ------------------------------------------------------------
create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_base text;
  v_username text;
begin
  v_base := lower(
    regexp_replace(
      split_part(coalesce(new.email, 'user'), '@', 1),
      '[^a-z0-9_-]',
      '',
      'g'
    )
  );

  if v_base is null or length(v_base) < 3 then
    v_base := 'user';
  end if;

  v_username := left(v_base, 25) || '_' || substr(replace(new.id::text, '-', ''), 1, 6);

  insert into identity.profiles (id, username, display_name)
  values (
    new.id,
    v_username,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), '')
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- Будет удалено в следующей миграции вместе с organizations.owner_id
create or replace function private.add_org_owner_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into identity.org_members (org_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (org_id, user_id) do update set role = 'owner';

  return new;
end;
$$;

-- ------------------------------------------------------------
-- RLS-хелперы (owner_id ещё существует до 16-й миграции)
-- ------------------------------------------------------------
create or replace function private.is_org_member(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from identity.org_members m
    where m.org_id = p_org_id
      and m.user_id = (select auth.uid())
  )
  or exists (
    select 1
    from identity.organizations o
    where o.id = p_org_id
      and o.owner_id = (select auth.uid())
  );
$$;

create or replace function private.has_org_role(p_org_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from identity.org_members m
    where m.org_id = p_org_id
      and m.user_id = (select auth.uid())
      and m.role = any(p_roles)
  )
  or (
    'owner' = any(p_roles)
    and exists (
      select 1
      from identity.organizations o
      where o.id = p_org_id
        and o.owner_id = (select auth.uid())
    )
  );
$$;

create or replace function private.has_project_access(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from workspace.projects p
    where p.id = p_project_id
      and p.deleted_at is null
      and private.is_org_member(p.org_id)
  );
$$;

create or replace function private.can_write_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from workspace.projects p
    where p.id = p_project_id
      and p.deleted_at is null
      and private.has_org_role(p.org_id, array['owner', 'admin', 'member'])
  );
$$;

create or replace function private.has_board_access(p_board_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from workspace.boards b
    join workspace.projects p on p.id = b.project_id
    where b.id = p_board_id
      and p.deleted_at is null
      and private.is_org_member(p.org_id)
  );
$$;

create or replace function private.can_write_board(p_board_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from workspace.boards b
    join workspace.projects p on p.id = b.project_id
    where b.id = p_board_id
      and p.deleted_at is null
      and private.has_org_role(p.org_id, array['owner', 'admin', 'member'])
  );
$$;

create or replace function private.node_project_id(p_node_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select n.project_id
  from graph.nodes n
  where n.id = p_node_id
    and n.deleted_at is null;
$$;

create or replace function private.integration_project_id(p_integration_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select i.project_id
  from git.integrations i
  where i.id = p_integration_id;
$$;

create or replace function private.portfolio_page_public(p_page_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from portfolio.portfolio_pages p
    where p.id = p_page_id
      and p.is_public
      and p.status = 'published'
  );
$$;

create or replace function private.is_portfolio_owner(p_page_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from portfolio.portfolio_pages p
    where p.id = p_page_id
      and p.profile_id = (select auth.uid())
  );
$$;

-- ------------------------------------------------------------
-- Триггеры целостности
-- ------------------------------------------------------------
create or replace function private.assign_node_number()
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
    update workspace.projects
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

create or replace function private.validate_node()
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

  if new.parent_id is not null then
    if new.parent_id = new.id then
      raise exception 'Node cannot be its own parent';
    end if;

    select n.project_id into v_parent_project
    from graph.nodes n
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
        from graph.nodes n
        join ancestors a on n.id = a.id
        where n.parent_id is not null
      )
      select 1 from ancestors where id = new.id
    ) then
      raise exception 'Cycle detected in node hierarchy';
    end if;
  end if;

  if new.column_id is not null then
    select c.status_key, b.project_id
      into v_column_status, v_column_project
      from workspace.columns c
      join workspace.boards b on b.id = c.board_id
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

create or replace function private.validate_edge()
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
  from graph.nodes n
  where n.id = new.source_id;

  select n.project_id into v_target_project
  from graph.nodes n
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
      from graph.edges e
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

create or replace function private.sync_column_status_to_nodes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status_key is distinct from old.status_key then
    update graph.nodes
       set status = new.status_key
     where column_id = new.id;
  end if;

  return new;
end;
$$;

create or replace function private.validate_git_link()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_integration_project uuid;
  v_node_project uuid;
begin
  select i.project_id into v_integration_project
  from git.integrations i
  where i.id = new.integration_id;

  select n.project_id into v_node_project
  from graph.nodes n
  where n.id = new.node_id;

  if v_integration_project is null then
    raise exception 'Integration % not found', new.integration_id;
  end if;

  if v_node_project is null then
    raise exception 'Node % not found', new.node_id;
  end if;

  if v_integration_project <> v_node_project then
    raise exception 'Git link must connect integration and node of the same project';
  end if;

  return new;
end;
$$;

create or replace function private.assign_document_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_next int;
begin
  if new.revision is null then
    perform pg_advisory_xact_lock(
      hashtextextended(new.node_id::text, 0)
    );

    select coalesce(max(revision), 0) + 1
      into v_next
      from collab.document_revisions
     where node_id = new.node_id;

    new.revision := v_next;
  end if;

  return new;
end;
$$;

create or replace function private.validate_artifact()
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
    from graph.nodes n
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

create or replace function private.handle_portfolio_publish()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' then
    if new.published_at is null
       or (tg_op = 'UPDATE' and old.status is distinct from 'published') then
      new.published_at := now();
    end if;
  else
    new.published_at := null;
  end if;

  return new;
end;
$$;

create or replace function private.check_action_project()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.node_id is not null and not exists (select from graph.nodes where id = new.node_id and project_id = new.project_id))
    or (new.ai_run_id is not null and not exists (select from ai.ai_runs where id = new.ai_run_id and project_id = new.project_id)) then
    raise exception 'Ссылка за пределами проекта';
  end if;
  return new;
end;
$$;

create or replace function private.check_done()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'done' and old.status is distinct from 'done' and exists (
    select from public.get_node_blockers(new.id) where status is distinct from 'done'
  ) then raise exception 'Есть открытые блокеры'; end if;
  return new;
end;
$$;

create or replace function private.check_analysis_project()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.project_id <> old.project_id then raise exception 'Нельзя сменить проект'; end if;
  if tg_table_name = 'analysis_findings' then
    if new.node_id is not null and not exists (select from graph.nodes where id = new.node_id and project_id = new.project_id)
      then raise exception 'Узел вне проекта'; end if;
    if new.ai_run_id is not null and not exists (select from ai.ai_runs where id = new.ai_run_id and project_id = new.project_id)
      then raise exception 'Запуск вне проекта'; end if;
  end if;
  return new;
end;
$$;

-- ------------------------------------------------------------
-- Публичные RPC (API-слой остаётся в public)
-- ------------------------------------------------------------
drop function if exists public.get_node_blockers(uuid);
create function public.get_node_blockers(p_node_id uuid)
returns setof graph.nodes
language sql
stable
set search_path = ''
as $$
  with recursive blockers(id) as (
    select e.source_id
    from graph.edges e
    where e.target_id = p_node_id
      and e.relation = 'blocks'

    union

    select e.source_id
    from graph.edges e
    join blockers b on e.target_id = b.id
    where e.relation = 'blocks'
  )
  select n.*
  from graph.nodes n
  join blockers b on b.id = n.id
  where n.deleted_at is null;
$$;

drop function if exists public.get_node_subgraph(uuid, int);
create function public.get_node_subgraph(
  p_node_id uuid,
  p_depth int default 2
)
returns table (
  id uuid,
  node_type text,
  title text,
  status text,
  depth int
)
language sql
stable
set search_path = ''
as $$
  with recursive neighbors(id, depth) as (
    select p_node_id, 0

    union

    select
      case
        when e.source_id = n.id then e.target_id
        else e.source_id
      end,
      n.depth + 1
    from neighbors n
    join graph.edges e
      on e.source_id = n.id or e.target_id = n.id
    where n.depth < greatest(0, least(coalesce(p_depth, 2), 5))
  )
  select
    nd.id,
    no.type as node_type,
    no.title,
    no.status,
    min(nd.depth)::int as depth
  from neighbors nd
  join graph.nodes no on no.id = nd.id
  where no.deleted_at is null
  group by nd.id, no.type, no.title, no.status
  order by min(nd.depth), no.title;
$$;

drop function if exists public.match_nodes(extensions.halfvec, uuid, int);
create function public.match_nodes(
  p_query_embedding extensions.halfvec(1536),
  p_project_id uuid,
  p_match_count int default 10
)
returns table (
  id uuid,
  title text,
  similarity double precision
)
language sql
stable
set search_path = graph, extensions
as $$
  select
    n.id,
    n.title,
    (1 - (n.embedding <=> p_query_embedding))::double precision as similarity
  from graph.nodes n
  where n.project_id = p_project_id
    and n.deleted_at is null
    and n.embedding is not null
  order by n.embedding <=> p_query_embedding
  limit greatest(1, least(coalesce(p_match_count, 10), 100));
$$;

revoke execute on function public.get_node_blockers(uuid) from public, anon;
revoke execute on function public.get_node_subgraph(uuid, int) from public, anon;
revoke execute on function public.match_nodes(extensions.halfvec, uuid, int) from public, anon;

grant execute on function public.get_node_blockers(uuid) to authenticated, service_role;
grant execute on function public.get_node_subgraph(uuid, int) to authenticated, service_role;
grant execute on function public.match_nodes(extensions.halfvec, uuid, int) to authenticated, service_role;

create or replace function public.agent_can_write(p_project uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select private.can_write_project(p_project);
$$;

create or replace function public.integration_secret(p_id uuid, p_hook boolean)
returns text
language sql
security definer
set search_path = ''
as $$
  select s.decrypted_secret
  from git.integrations i
  join vault.decrypted_secrets s
    on s.id = case when p_hook then i.webhook_secret_id else i.access_token_secret_id end
  where i.id = p_id and i.sync_enabled;
$$;

revoke execute on function public.integration_secret(uuid, boolean) from public, anon, authenticated;
grant execute on function public.integration_secret(uuid, boolean) to service_role;

create or replace function public.materialize_repo(p_project uuid, p_plan jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  board uuid; col uuid; item jsonb; nid uuid; ids jsonb := '{}'; cols jsonb := '{}';
  nb int := 0; nc int := 0; nn int := 0; ne int := 0;
begin
  perform from workspace.projects where id = p_project for update;
  if not found then raise exception 'Проект не найден'; end if;
  select id into board from workspace.boards where project_id = p_project and is_default and view_type = 'kanban';
  if board is null then
    insert into workspace.boards(project_id,name,view_type,is_default)
      values (p_project,left(p_plan#>>'{project,name}',120),'kanban',true) returning id into board;
    nb := 1;
  end if;
  for item in select value from jsonb_array_elements(p_plan->'stages') loop
    select id into col from workspace.columns where board_id = board and status_key = item->>'key' order by position,id limit 1;
    if col is null then
      insert into workspace.columns(board_id,name,status_key,position)
        values(board,item->>'name',item->>'key',(item->>'position')::int) returning id into col;
      nc := nc+1;
    end if;
    cols := cols || jsonb_build_object(item->>'key',col);
  end loop;
  for item in select value from jsonb_array_elements(p_plan->'nodes') loop
    if item->>'parent' is not null and not (ids ? (item->>'parent')) then raise exception 'Не найден родитель'; end if;
    select id into nid from graph.nodes where project_id = p_project and metadata->>'importKey' = item->>'key' limit 1;
    if nid is null then
      insert into graph.nodes(project_id,type,title,content,column_id,parent_id,generated_by_ai,metadata)
        values(p_project,item->>'type',item->>'title',item->>'content',(cols->>(item->>'stage'))::uuid,
          (ids->>(item->>'parent'))::uuid,coalesce((item->>'generatedByAi')::boolean,false),
          jsonb_build_object('importKey',item->>'key','url',item->>'url')) returning id into nid;
      nn := nn+1;
    end if;
    ids := ids || jsonb_build_object(item->>'key',nid);
  end loop;
  for item in select value from jsonb_array_elements(p_plan->'edges') loop
    insert into graph.edges(source_id,target_id,relation)
      values((ids->>(item->>'source'))::uuid,(ids->>(item->>'target'))::uuid,item->>'relation') on conflict do nothing;
    if found then ne := ne+1; end if;
  end loop;
  return jsonb_build_object('boards',nb,'columns',nc,'nodes',nn,'edges',ne);
end;
$$;

revoke execute on function public.materialize_repo(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.materialize_repo(uuid, jsonb) to service_role;

create or replace function public.finding_to_task(p_finding uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare f ai.analysis_findings%rowtype; nid uuid;
begin
  select * into f from ai.analysis_findings where id = p_finding for update;
  if not found or private.can_write_project(f.project_id) is not true then
    raise exception 'Нет доступа к наблюдению' using errcode = '42501';
  end if;
  if f.node_id is not null then return f.node_id; end if;
  insert into graph.nodes(project_id,type,title,content)
    values (f.project_id,'task',f.title,concat_ws(E'\n\n',f.detail,jsonb_pretty(f.evidence))) returning id into nid;
  update ai.analysis_findings set node_id = nid where id = f.id;
  return nid;
end;
$$;

revoke execute on function public.finding_to_task(uuid) from public, anon;
grant execute on function public.finding_to_task(uuid) to authenticated, service_role;
