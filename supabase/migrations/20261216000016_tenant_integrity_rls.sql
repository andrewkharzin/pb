-- ============================================================
-- Tenant integrity + RLS by org_id + owner_id cleanup
-- ============================================================

-- ------------------------------------------------------------
-- Сбрасываем старые политики: они ссылаются на owner_id и джойн-цепочки
-- ------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname in (
      'identity', 'workspace', 'graph', 'collab', 'ai', 'git', 'portfolio', 'audit'
    )
  loop
    execute format(
      'drop policy if exists %I on %I.%I',
      r.policyname, r.schemaname, r.tablename
    );
  end loop;
end;
$$;

-- ------------------------------------------------------------
-- 1. owner_id -> org_members(role = 'owner') — один источник истины
-- ------------------------------------------------------------
insert into identity.org_members (org_id, user_id, role)
select o.id, o.owner_id, 'owner'
from identity.organizations o
on conflict (org_id, user_id) do update set role = 'owner';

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
  );
$$;

create or replace function private.can_write_org(p_org_id uuid)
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
      and m.role in ('owner', 'admin', 'member')
  );
$$;

revoke execute on function private.can_write_org(uuid) from public, anon;
grant execute on function private.can_write_org(uuid) to authenticated, service_role;

drop trigger if exists trg_organizations_add_owner on identity.organizations;
drop function if exists private.add_org_owner_member();

alter table identity.organizations drop column owner_id;

create index if not exists org_members_org_role_idx
  on identity.org_members (org_id, role);

-- Организация не может остаться без owner (кроме каскадного удаления)
create or replace function private.guard_org_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.role = 'owner'
       and exists (select 1 from identity.organizations o where o.id = old.org_id)
       and exists (select 1 from identity.profiles p where p.id = old.user_id)
       and not exists (
         select 1
         from identity.org_members m
         where m.org_id = old.org_id
           and m.user_id <> old.user_id
           and m.role = 'owner'
       )
    then
      raise exception 'Organization must keep at least one owner'
        using errcode = '23514';
    end if;
    return old;
  end if;

  if old.role = 'owner'
     and (
       new.role <> 'owner'
       or new.org_id <> old.org_id
       or new.user_id <> old.user_id
     )
     and exists (select 1 from identity.organizations o where o.id = old.org_id)
     and exists (select 1 from identity.profiles p where p.id = old.user_id)
     and not exists (
       select 1
       from identity.org_members m
       where m.org_id = old.org_id
         and m.user_id <> old.user_id
         and m.role = 'owner'
     )
  then
    raise exception 'Organization must keep at least one owner'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke execute on function private.guard_org_owner() from public, anon, authenticated;
create trigger trg_org_members_guard_owner
  before update or delete on identity.org_members
  for each row execute function private.guard_org_owner();

-- Создание организации только атомарным RPC (владелец добавляется сразу)
create or replace function public.create_organization(p_name text, p_slug text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  insert into identity.organizations (name, slug)
  values (p_name, p_slug)
  returning id into v_id;

  insert into identity.org_members (org_id, user_id, role)
  values (v_id, v_uid, 'owner');

  return v_id;
end;
$$;

revoke execute on function public.create_organization(text, text) from public, anon;
grant execute on function public.create_organization(text, text) to authenticated, service_role;

-- ------------------------------------------------------------
-- 2. Денормализация org_id во все tenant-таблицы + бэкфилл
-- ------------------------------------------------------------
alter table workspace.boards add column org_id uuid;
alter table workspace.columns add column org_id uuid;
alter table graph.nodes add column org_id uuid;
alter table graph.edges add column org_id uuid;
alter table collab.comments add column org_id uuid;
alter table collab.document_revisions add column org_id uuid;
alter table collab.artifacts add column org_id uuid;
alter table ai.ai_runs add column org_id uuid;
alter table ai.agent_configs add column org_id uuid;
alter table ai.agent_actions add column org_id uuid;
alter table ai.analysis_findings add column org_id uuid;
alter table ai.dependency_entries add column org_id uuid;
alter table git.integrations add column org_id uuid;
alter table git.git_links add column org_id uuid;
alter table git.git_webhook_deliveries add column org_id uuid;
alter table portfolio.portfolio_pages add column org_id uuid;

update workspace.boards b
set org_id = p.org_id
from workspace.projects p
where p.id = b.project_id;

update workspace.columns c
set org_id = b.org_id
from workspace.boards b
where b.id = c.board_id;

update graph.nodes n
set org_id = p.org_id
from workspace.projects p
where p.id = n.project_id;

update graph.edges e
set org_id = n.org_id
from graph.nodes n
where n.id = e.source_id;

update collab.comments c
set org_id = n.org_id
from graph.nodes n
where n.id = c.node_id;

update collab.document_revisions d
set org_id = n.org_id
from graph.nodes n
where n.id = d.node_id;

update collab.artifacts a
set org_id = p.org_id
from workspace.projects p
where p.id = a.project_id;

update ai.ai_runs r
set org_id = p.org_id
from workspace.projects p
where p.id = r.project_id;

update ai.agent_configs c
set org_id = p.org_id
from workspace.projects p
where p.id = c.project_id;

update ai.agent_actions a
set org_id = p.org_id
from workspace.projects p
where p.id = a.project_id;

update ai.analysis_findings f
set org_id = p.org_id
from workspace.projects p
where p.id = f.project_id;

update ai.dependency_entries d
set org_id = p.org_id
from workspace.projects p
where p.id = d.project_id;

update git.integrations i
set org_id = p.org_id
from workspace.projects p
where p.id = i.project_id;

update git.git_links l
set org_id = i.org_id
from git.integrations i
where i.id = l.integration_id;

update git.git_webhook_deliveries d
set org_id = i.org_id
from git.integrations i
where i.id = d.integration_id;

update portfolio.portfolio_pages pp
set org_id = p.org_id
from workspace.projects p
where p.id = pp.project_id;

alter table workspace.boards alter column org_id set not null;
alter table workspace.columns alter column org_id set not null;
alter table graph.nodes alter column org_id set not null;
alter table graph.edges alter column org_id set not null;
alter table collab.comments alter column org_id set not null;
alter table collab.document_revisions alter column org_id set not null;
alter table collab.artifacts alter column org_id set not null;
alter table ai.ai_runs alter column org_id set not null;
alter table ai.prompt_templates alter column org_id set not null;
alter table ai.agent_configs alter column org_id set not null;
alter table ai.agent_actions alter column org_id set not null;
alter table ai.analysis_findings alter column org_id set not null;
alter table ai.dependency_entries alter column org_id set not null;
alter table git.integrations alter column org_id set not null;
alter table git.git_links alter column org_id set not null;
-- deliveries без привязки к интеграции (неизвестный репозиторий) остаются org_id = null
-- portfolio_pages личные; org_id появляется только при привязке к проекту

-- ------------------------------------------------------------
-- 3. Триггеры, которые сами проставляют org_id (клиент не может его подменить)
-- ------------------------------------------------------------
create or replace function private.assign_project_org()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
begin
  select p.org_id into v_org
  from workspace.projects p
  where p.id = new.project_id;

  if v_org is null then
    raise exception 'Project % not found', new.project_id using errcode = '23503';
  end if;

  new.org_id := v_org;
  return new;
end;
$$;

create or replace function private.assign_board_org()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
begin
  select b.org_id into v_org
  from workspace.boards b
  where b.id = new.board_id;

  if v_org is null then
    raise exception 'Board % not found', new.board_id using errcode = '23503';
  end if;

  new.org_id := v_org;
  return new;
end;
$$;

create or replace function private.assign_node_org()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
begin
  select n.org_id into v_org
  from graph.nodes n
  where n.id = new.node_id;

  if v_org is null then
    raise exception 'Node % not found', new.node_id using errcode = '23503';
  end if;

  new.org_id := v_org;
  return new;
end;
$$;

create or replace function private.assign_edge_org()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
begin
  select n.org_id into v_org
  from graph.nodes n
  where n.id = new.source_id;

  if v_org is null then
    raise exception 'Node % not found', new.source_id using errcode = '23503';
  end if;

  new.org_id := v_org;
  return new;
end;
$$;

create or replace function private.assign_integration_org()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.integration_id is null then
    new.org_id := null;
    return new;
  end if;

  select i.org_id into new.org_id
  from git.integrations i
  where i.id = new.integration_id;

  if new.org_id is null then
    raise exception 'Integration % not found', new.integration_id using errcode = '23503';
  end if;

  return new;
end;
$$;

create or replace function private.assign_comment_org()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
begin
  select c.org_id into v_org
  from collab.comments c
  where c.id = new.comment_id;

  if v_org is null then
    raise exception 'Comment % not found', new.comment_id using errcode = '23503';
  end if;

  new.org_id := v_org;
  return new;
end;
$$;

create or replace function private.assign_portfolio_org()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
begin
  if new.project_id is null then
    new.org_id := null;
    return new;
  end if;

  select p.org_id into v_org
  from workspace.projects p
  where p.id = new.project_id;

  if v_org is null then
    raise exception 'Project % not found', new.project_id using errcode = '23503';
  end if;

  if not exists (
    select 1
    from identity.org_members m
    where m.org_id = v_org
      and m.user_id = new.profile_id
  ) then
    raise exception 'Profile is not a member of the project organization'
      using errcode = '42501';
  end if;

  new.org_id := v_org;
  return new;
end;
$$;

revoke execute on function private.assign_project_org() from public, anon, authenticated;
revoke execute on function private.assign_board_org() from public, anon, authenticated;
revoke execute on function private.assign_node_org() from public, anon, authenticated;
revoke execute on function private.assign_edge_org() from public, anon, authenticated;
revoke execute on function private.assign_integration_org() from public, anon, authenticated;
revoke execute on function private.assign_comment_org() from public, anon, authenticated;
revoke execute on function private.assign_portfolio_org() from public, anon, authenticated;

create trigger trg_boards_00_org
  before insert or update of project_id, org_id on workspace.boards
  for each row execute function private.assign_project_org();

create trigger trg_columns_00_org
  before insert or update of board_id, org_id on workspace.columns
  for each row execute function private.assign_board_org();

create trigger trg_nodes_00_org
  before insert or update of project_id, org_id on graph.nodes
  for each row execute function private.assign_project_org();

create trigger trg_edges_00_org
  before insert or update of source_id, target_id, org_id on graph.edges
  for each row execute function private.assign_edge_org();

create trigger trg_comments_00_org
  before insert or update of node_id, org_id on collab.comments
  for each row execute function private.assign_node_org();

create trigger trg_document_revisions_00_org
  before insert or update of node_id, org_id on collab.document_revisions
  for each row execute function private.assign_node_org();

create trigger trg_artifacts_00_org
  before insert or update of project_id, org_id on collab.artifacts
  for each row execute function private.assign_project_org();

create trigger trg_ai_runs_00_org
  before insert or update of project_id, org_id on ai.ai_runs
  for each row execute function private.assign_project_org();

create trigger trg_agent_configs_00_org
  before insert or update of project_id, org_id on ai.agent_configs
  for each row execute function private.assign_project_org();

create trigger trg_agent_actions_00_org
  before insert or update of project_id, org_id on ai.agent_actions
  for each row execute function private.assign_project_org();

create trigger trg_analysis_findings_00_org
  before insert or update of project_id, org_id on ai.analysis_findings
  for each row execute function private.assign_project_org();

create trigger trg_dependency_entries_00_org
  before insert or update of project_id, org_id on ai.dependency_entries
  for each row execute function private.assign_project_org();

create trigger trg_integrations_00_org
  before insert or update of project_id, org_id on git.integrations
  for each row execute function private.assign_project_org();

create trigger trg_git_links_00_org
  before insert or update of integration_id, org_id on git.git_links
  for each row execute function private.assign_integration_org();

create trigger trg_git_webhook_deliveries_00_org
  before insert or update of integration_id, org_id on git.git_webhook_deliveries
  for each row execute function private.assign_integration_org();

create trigger trg_portfolio_pages_00_org
  before insert or update of profile_id, project_id, org_id on portfolio.portfolio_pages
  for each row execute function private.assign_portfolio_org();

-- ------------------------------------------------------------
-- 4. Составные FK (id, org_id): целостность арендатора на уровне БД
--    Имена старых FK сохраняем — на них завязаны PostgREST-эмбеды.
-- ------------------------------------------------------------
alter table workspace.projects
  add constraint projects_id_org_key unique (id, org_id);

alter table workspace.boards
  add constraint boards_id_org_key unique (id, org_id);
alter table workspace.boards drop constraint boards_project_id_fkey;
alter table workspace.boards
  add constraint boards_project_id_fkey
  foreign key (project_id, org_id)
  references workspace.projects (id, org_id) on delete cascade;

alter table workspace.columns drop constraint columns_board_id_fkey;
alter table workspace.columns
  add constraint columns_board_id_fkey
  foreign key (board_id, org_id)
  references workspace.boards (id, org_id) on delete cascade;

alter table graph.nodes
  add constraint nodes_id_org_key unique (id, org_id);
alter table graph.nodes drop constraint nodes_project_id_fkey;
alter table graph.nodes
  add constraint nodes_project_id_fkey
  foreign key (project_id, org_id)
  references workspace.projects (id, org_id) on delete cascade;

alter table graph.edges drop constraint edges_source_id_fkey;
alter table graph.edges drop constraint edges_target_id_fkey;
alter table graph.edges
  add constraint edges_source_id_fkey
  foreign key (source_id, org_id)
  references graph.nodes (id, org_id) on delete cascade;
alter table graph.edges
  add constraint edges_target_id_fkey
  foreign key (target_id, org_id)
  references graph.nodes (id, org_id) on delete cascade;

alter table collab.comments
  add constraint comments_id_org_key unique (id, org_id);
alter table collab.comments drop constraint comments_node_id_fkey;
alter table collab.comments
  add constraint comments_node_id_fkey
  foreign key (node_id, org_id)
  references graph.nodes (id, org_id) on delete cascade;

alter table collab.document_revisions drop constraint document_revisions_node_id_fkey;
alter table collab.document_revisions
  add constraint document_revisions_node_id_fkey
  foreign key (node_id, org_id)
  references graph.nodes (id, org_id) on delete cascade;

alter table collab.artifacts drop constraint artifacts_project_id_fkey;
alter table collab.artifacts
  add constraint artifacts_project_id_fkey
  foreign key (project_id, org_id)
  references workspace.projects (id, org_id) on delete cascade;

alter table ai.ai_runs drop constraint ai_runs_project_id_fkey;
alter table ai.ai_runs
  add constraint ai_runs_project_id_fkey
  foreign key (project_id, org_id)
  references workspace.projects (id, org_id) on delete cascade;

alter table ai.agent_configs drop constraint agent_configs_project_id_fkey;
alter table ai.agent_configs
  add constraint agent_configs_project_id_fkey
  foreign key (project_id, org_id)
  references workspace.projects (id, org_id) on delete cascade;

alter table ai.agent_actions drop constraint agent_actions_project_id_fkey;
alter table ai.agent_actions
  add constraint agent_actions_project_id_fkey
  foreign key (project_id, org_id)
  references workspace.projects (id, org_id) on delete cascade;

alter table ai.analysis_findings drop constraint analysis_findings_project_id_fkey;
alter table ai.analysis_findings
  add constraint analysis_findings_project_id_fkey
  foreign key (project_id, org_id)
  references workspace.projects (id, org_id) on delete cascade;

alter table ai.dependency_entries drop constraint dependency_entries_project_id_fkey;
alter table ai.dependency_entries
  add constraint dependency_entries_project_id_fkey
  foreign key (project_id, org_id)
  references workspace.projects (id, org_id) on delete cascade;

alter table git.integrations
  add constraint integrations_id_org_key unique (id, org_id);
alter table git.integrations drop constraint integrations_project_id_fkey;
alter table git.integrations
  add constraint integrations_project_id_fkey
  foreign key (project_id, org_id)
  references workspace.projects (id, org_id) on delete cascade;

alter table git.git_links drop constraint git_links_integration_id_fkey;
alter table git.git_links drop constraint git_links_node_id_fkey;
alter table git.git_links
  add constraint git_links_integration_id_fkey
  foreign key (integration_id, org_id)
  references git.integrations (id, org_id) on delete cascade;
alter table git.git_links
  add constraint git_links_node_id_fkey
  foreign key (node_id, org_id)
  references graph.nodes (id, org_id) on delete cascade;

alter table git.git_webhook_deliveries drop constraint git_webhook_deliveries_integration_id_fkey;
alter table git.git_webhook_deliveries
  add constraint git_webhook_deliveries_integration_id_fkey
  foreign key (integration_id, org_id)
  references git.integrations (id, org_id) on delete cascade;

alter table portfolio.portfolio_pages drop constraint portfolio_pages_project_id_fkey;
alter table portfolio.portfolio_pages
  add constraint portfolio_pages_project_id_fkey
  foreign key (project_id, org_id)
  references workspace.projects (id, org_id) on delete set null;
alter table portfolio.portfolio_pages
  add constraint portfolio_pages_org_project_chk
  check ((project_id is null) = (org_id is null));

-- ------------------------------------------------------------
-- 5. Бизнес-уникальность и комментарии-mentions через junction-таблицу
-- ------------------------------------------------------------
alter table workspace.columns
  add constraint columns_board_status_key unique (board_id, status_key);

alter table portfolio.portfolio_blocks
  add constraint portfolio_blocks_page_position_key
  unique (page_id, position) deferrable initially deferred;

create table collab.comment_mentions (
  comment_id uuid not null,
  user_id uuid not null references identity.profiles (id) on delete cascade,
  org_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id),
  constraint comment_mentions_comment_id_fkey
    foreign key (comment_id, org_id)
    references collab.comments (id, org_id) on delete cascade
);

insert into collab.comment_mentions (comment_id, user_id, org_id)
select c.id, u.user_id, c.org_id
from collab.comments c
cross join lateral unnest(c.mentions) as u(user_id)
join identity.profiles p on p.id = u.user_id
on conflict (comment_id, user_id) do nothing;

alter table collab.comments drop column mentions;

create trigger trg_comment_mentions_00_org
  before insert or update of comment_id, org_id on collab.comment_mentions
  for each row execute function private.assign_comment_org();

-- ------------------------------------------------------------
-- 6. Индексы под tenant-фильтрацию (RLS) и выборки
-- ------------------------------------------------------------
create index boards_org_idx on workspace.boards (org_id);
create index columns_org_idx on workspace.columns (org_id, board_id);
create index nodes_org_project_idx on graph.nodes (org_id, project_id) where deleted_at is null;
create index nodes_org_active_idx on graph.nodes (org_id, updated_at desc) where deleted_at is null;
create index edges_org_idx on graph.edges (org_id);
create index comments_org_node_idx on collab.comments (org_id, node_id, created_at) where deleted_at is null;
create index comments_node_active_idx on collab.comments (node_id, created_at) where deleted_at is null;
create index comment_mentions_user_idx on collab.comment_mentions (org_id, user_id);
create index document_revisions_org_idx on collab.document_revisions (org_id, node_id, revision desc);
create index artifacts_org_project_idx on collab.artifacts (org_id, project_id, kind);
create index ai_runs_org_kind_idx on ai.ai_runs (org_id, kind, started_at desc);
create index agent_configs_org_idx on ai.agent_configs (org_id);
create index agent_actions_org_queue_idx on ai.agent_actions (org_id, state, created_at desc);
create index findings_org_queue_idx on ai.analysis_findings (org_id, state, severity);
create index dependency_entries_org_idx on ai.dependency_entries (org_id, project_id);
create index integrations_org_idx on git.integrations (org_id, project_id);
create index git_links_org_idx on git.git_links (org_id, integration_id);
create index git_webhook_deliveries_org_idx on git.git_webhook_deliveries (org_id, received_at desc);
create index portfolio_pages_org_idx on portfolio.portfolio_pages (org_id) where org_id is not null;
create index audit_log_entity_idx on audit.audit_log (org_id, entity_type, entity_id, created_at desc);

-- ------------------------------------------------------------
-- 7. RLS по org_id (без джойнов в политиках)
-- ------------------------------------------------------------
alter table collab.comment_mentions enable row level security;

-- profiles
create policy profiles_select_authenticated
  on identity.profiles for select to authenticated
  using (true);
create policy profiles_insert_self
  on identity.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy profiles_update_self
  on identity.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- organizations (insert только через public.create_organization)
create policy organizations_select_member
  on identity.organizations for select to authenticated
  using (private.is_org_member(id));
create policy organizations_update_admin
  on identity.organizations for update to authenticated
  using (private.has_org_role(id, array['owner', 'admin']))
  with check (private.has_org_role(id, array['owner', 'admin']));
create policy organizations_delete_owner
  on identity.organizations for delete to authenticated
  using (private.has_org_role(id, array['owner']));

-- org_members
create policy org_members_select_member
  on identity.org_members for select to authenticated
  using (private.is_org_member(org_id) or user_id = (select auth.uid()));
create policy org_members_insert_admin
  on identity.org_members for insert to authenticated
  with check (
    private.has_org_role(org_id, array['owner', 'admin'])
    and (role <> 'owner' or private.has_org_role(org_id, array['owner']))
  );
create policy org_members_update_admin
  on identity.org_members for update to authenticated
  using (private.has_org_role(org_id, array['owner', 'admin']))
  with check (
    private.has_org_role(org_id, array['owner', 'admin'])
    and (role <> 'owner' or private.has_org_role(org_id, array['owner']))
  );
create policy org_members_delete_admin
  on identity.org_members for delete to authenticated
  using (private.has_org_role(org_id, array['owner', 'admin']));

-- projects
create policy projects_select_member
  on workspace.projects for select to authenticated
  using (private.is_org_member(org_id));
create policy projects_insert_writer
  on workspace.projects for insert to authenticated
  with check (private.can_write_org(org_id));
create policy projects_update_writer
  on workspace.projects for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));
create policy projects_delete_admin
  on workspace.projects for delete to authenticated
  using (private.has_org_role(org_id, array['owner', 'admin']));

-- boards
create policy boards_select_member
  on workspace.boards for select to authenticated
  using (private.is_org_member(org_id));
create policy boards_insert_writer
  on workspace.boards for insert to authenticated
  with check (private.can_write_org(org_id));
create policy boards_update_writer
  on workspace.boards for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));
create policy boards_delete_writer
  on workspace.boards for delete to authenticated
  using (private.can_write_org(org_id));

-- columns
create policy columns_select_member
  on workspace.columns for select to authenticated
  using (private.is_org_member(org_id));
create policy columns_insert_writer
  on workspace.columns for insert to authenticated
  with check (private.can_write_org(org_id));
create policy columns_update_writer
  on workspace.columns for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));
create policy columns_delete_writer
  on workspace.columns for delete to authenticated
  using (private.can_write_org(org_id));

-- nodes
create policy nodes_select_member
  on graph.nodes for select to authenticated
  using (private.is_org_member(org_id));
create policy nodes_insert_writer
  on graph.nodes for insert to authenticated
  with check (private.can_write_org(org_id));
create policy nodes_update_writer
  on graph.nodes for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));
create policy nodes_delete_writer
  on graph.nodes for delete to authenticated
  using (private.can_write_org(org_id));

-- edges
create policy edges_select_member
  on graph.edges for select to authenticated
  using (private.is_org_member(org_id));
create policy edges_insert_writer
  on graph.edges for insert to authenticated
  with check (private.can_write_org(org_id));
create policy edges_update_writer
  on graph.edges for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));
create policy edges_delete_writer
  on graph.edges for delete to authenticated
  using (private.can_write_org(org_id));

-- comments
create policy comments_select_member
  on collab.comments for select to authenticated
  using (private.is_org_member(org_id));
create policy comments_insert_writer
  on collab.comments for insert to authenticated
  with check (private.can_write_org(org_id));
create policy comments_update_writer
  on collab.comments for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));
create policy comments_delete_writer
  on collab.comments for delete to authenticated
  using (private.can_write_org(org_id));

-- comment_mentions
create policy comment_mentions_select_member
  on collab.comment_mentions for select to authenticated
  using (private.is_org_member(org_id));
create policy comment_mentions_insert_writer
  on collab.comment_mentions for insert to authenticated
  with check (private.can_write_org(org_id));
create policy comment_mentions_delete_writer
  on collab.comment_mentions for delete to authenticated
  using (private.can_write_org(org_id));

-- document_revisions
create policy document_revisions_select_member
  on collab.document_revisions for select to authenticated
  using (private.is_org_member(org_id));
create policy document_revisions_insert_writer
  on collab.document_revisions for insert to authenticated
  with check (private.can_write_org(org_id));
create policy document_revisions_update_writer
  on collab.document_revisions for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));
create policy document_revisions_delete_writer
  on collab.document_revisions for delete to authenticated
  using (private.can_write_org(org_id));

-- artifacts
create policy artifacts_select_member
  on collab.artifacts for select to authenticated
  using (private.is_org_member(org_id));
create policy artifacts_insert_writer
  on collab.artifacts for insert to authenticated
  with check (private.can_write_org(org_id));
create policy artifacts_update_writer
  on collab.artifacts for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));
create policy artifacts_delete_writer
  on collab.artifacts for delete to authenticated
  using (private.can_write_org(org_id));

-- ai_runs (запись только service_role)
create policy ai_runs_select_member
  on ai.ai_runs for select to authenticated
  using (private.is_org_member(org_id));

-- prompt_templates
create policy prompt_templates_select_member
  on ai.prompt_templates for select to authenticated
  using (private.is_org_member(org_id));
create policy prompt_templates_insert_writer
  on ai.prompt_templates for insert to authenticated
  with check (private.can_write_org(org_id));
create policy prompt_templates_update_writer
  on ai.prompt_templates for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));
create policy prompt_templates_delete_writer
  on ai.prompt_templates for delete to authenticated
  using (private.can_write_org(org_id));

-- agent_configs
create policy configs_read
  on ai.agent_configs for select to authenticated
  using (private.is_org_member(org_id));
create policy configs_insert
  on ai.agent_configs for insert to authenticated
  with check (private.can_write_org(org_id));
create policy configs_update
  on ai.agent_configs for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));
create policy configs_delete
  on ai.agent_configs for delete to authenticated
  using (private.can_write_org(org_id));

-- agent_actions
create policy actions_read
  on ai.agent_actions for select to authenticated
  using (private.is_org_member(org_id));
create policy actions_insert
  on ai.agent_actions for insert to authenticated
  with check (
    private.can_write_org(org_id)
    and state = 'proposed'
    and decided_by is null
    and decided_at is null
    and applied_at is null
  );
create policy actions_update
  on ai.agent_actions for update to authenticated
  using (private.can_write_org(org_id) and state = 'proposed')
  with check (
    private.can_write_org(org_id)
    and state in ('approved', 'rejected')
    and decided_by = (select auth.uid())
    and decided_at is not null
  );

-- analysis_findings
create policy findings_read
  on ai.analysis_findings for select to authenticated
  using (private.is_org_member(org_id));
create policy findings_add
  on ai.analysis_findings for insert to authenticated
  with check (private.can_write_org(org_id));
create policy findings_edit
  on ai.analysis_findings for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));

-- dependency_entries
create policy dependencies_read
  on ai.dependency_entries for select to authenticated
  using (private.is_org_member(org_id));
create policy dependencies_add
  on ai.dependency_entries for insert to authenticated
  with check (private.can_write_org(org_id));
create policy dependencies_edit
  on ai.dependency_entries for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));

-- integrations
create policy integrations_select_member
  on git.integrations for select to authenticated
  using (private.is_org_member(org_id));
create policy integrations_insert_writer
  on git.integrations for insert to authenticated
  with check (private.can_write_org(org_id));
create policy integrations_update_writer
  on git.integrations for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));
create policy integrations_delete_writer
  on git.integrations for delete to authenticated
  using (private.can_write_org(org_id));

-- git_links
create policy git_links_select_member
  on git.git_links for select to authenticated
  using (private.is_org_member(org_id));
create policy git_links_insert_writer
  on git.git_links for insert to authenticated
  with check (private.can_write_org(org_id));
create policy git_links_update_writer
  on git.git_links for update to authenticated
  using (private.can_write_org(org_id))
  with check (private.can_write_org(org_id));
create policy git_links_delete_writer
  on git.git_links for delete to authenticated
  using (private.can_write_org(org_id));

-- git_webhook_deliveries (пишет только service_role)
create policy git_webhook_deliveries_select_member
  on git.git_webhook_deliveries for select to authenticated
  using (org_id is not null and private.is_org_member(org_id));

-- portfolio_pages
create policy portfolio_pages_public_read
  on portfolio.portfolio_pages for select to anon, authenticated
  using (is_public and status = 'published');
create policy portfolio_pages_owner_read
  on portfolio.portfolio_pages for select to authenticated
  using (profile_id = (select auth.uid()));
create policy portfolio_pages_owner_insert
  on portfolio.portfolio_pages for insert to authenticated
  with check (profile_id = (select auth.uid()));
create policy portfolio_pages_owner_update
  on portfolio.portfolio_pages for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));
create policy portfolio_pages_owner_delete
  on portfolio.portfolio_pages for delete to authenticated
  using (profile_id = (select auth.uid()));

-- portfolio_blocks
create policy portfolio_blocks_public_read
  on portfolio.portfolio_blocks for select to anon, authenticated
  using (private.portfolio_page_public(page_id));
create policy portfolio_blocks_owner_read
  on portfolio.portfolio_blocks for select to authenticated
  using (private.is_portfolio_owner(page_id));
create policy portfolio_blocks_owner_insert
  on portfolio.portfolio_blocks for insert to authenticated
  with check (
    private.is_portfolio_owner(page_id)
    and (
      node_id is null
      or private.has_project_access(private.node_project_id(node_id))
    )
  );
create policy portfolio_blocks_owner_update
  on portfolio.portfolio_blocks for update to authenticated
  using (private.is_portfolio_owner(page_id))
  with check (
    private.is_portfolio_owner(page_id)
    and (
      node_id is null
      or private.has_project_access(private.node_project_id(node_id))
    )
  );
create policy portfolio_blocks_owner_delete
  on portfolio.portfolio_blocks for delete to authenticated
  using (private.is_portfolio_owner(page_id));

-- audit_log (запись только service_role)
create policy audit_log_select_member
  on audit.audit_log for select to authenticated
  using (private.is_org_member(org_id));

-- ------------------------------------------------------------
-- 8. Права на схемы и таблицы
-- ------------------------------------------------------------
revoke all on schema identity, workspace, graph, collab, ai, git, portfolio, audit, billing
  from public, anon;
grant usage on schema identity, workspace, graph, collab, ai, git, portfolio, audit, billing
  to authenticated, service_role;
grant usage on schema portfolio to anon;

revoke all on all tables in schema identity, workspace, graph, collab, ai, git, portfolio, audit, billing
  from public, anon, authenticated;

-- identity
grant select, insert, update, delete on identity.profiles to authenticated;
grant select, update, delete on identity.organizations to authenticated;
grant select, insert, update, delete on identity.org_members to authenticated;

-- workspace / graph
grant select, insert, update, delete on all tables in schema workspace to authenticated;
grant select, insert, update, delete on all tables in schema graph to authenticated;

-- collab
grant select, insert, update, delete on
  collab.comments, collab.document_revisions, collab.artifacts
  to authenticated;
grant select, insert, delete on collab.comment_mentions to authenticated;

-- ai
grant select on ai.ai_runs to authenticated;
grant select, insert, update, delete on
  ai.prompt_templates, ai.agent_configs
  to authenticated;
grant select, insert on ai.agent_actions to authenticated;
grant update (state, decided_by, decided_at) on ai.agent_actions to authenticated;
grant select, insert, update on
  ai.analysis_findings, ai.dependency_entries
  to authenticated;

-- git
grant select, delete on git.integrations to authenticated;
grant insert (project_id, provider, repo_owner, repo_name, repo_url, created_by)
  on git.integrations to authenticated;
grant update (sync_enabled) on git.integrations to authenticated;
grant select, insert, update, delete on git.git_links to authenticated;
grant select on git.git_webhook_deliveries to authenticated;

-- portfolio
grant select on portfolio.portfolio_pages, portfolio.portfolio_blocks to anon;
grant select, insert, update, delete
  on portfolio.portfolio_pages, portfolio.portfolio_blocks
  to authenticated;

-- audit
grant select on audit.audit_log to authenticated;

-- service_role
grant all on all tables in schema identity, workspace, graph, collab, ai, git, portfolio, audit, billing
  to service_role;
grant usage, select on all sequences in schema identity, workspace, graph, collab, ai, git, portfolio, audit
  to service_role;

revoke execute on function private.assign_project_org() from public, anon, authenticated;
revoke execute on function private.assign_board_org() from public, anon, authenticated;
revoke execute on function private.assign_node_org() from public, anon, authenticated;
revoke execute on function private.assign_edge_org() from public, anon, authenticated;
revoke execute on function private.assign_integration_org() from public, anon, authenticated;
revoke execute on function private.assign_comment_org() from public, anon, authenticated;
revoke execute on function private.assign_portfolio_org() from public, anon, authenticated;
revoke execute on function private.guard_org_owner() from public, anon, authenticated;
revoke execute on function private.handle_portfolio_publish() from public, anon, authenticated;
