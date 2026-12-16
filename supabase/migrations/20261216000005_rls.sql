-- ============================================================
-- RLS: хелперы (схема private) + политики public
-- ============================================================

create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;
grant usage on schema public to authenticated, service_role;

-- ------------------------------------------------------------
-- Хелперы доступа (security definer: обходят RLS при чтении членства)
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
    from public.org_members m
    where m.org_id = p_org_id
      and m.user_id = (select auth.uid())
  )
  or exists (
    select 1
    from public.organizations o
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
    from public.org_members m
    where m.org_id = p_org_id
      and m.user_id = (select auth.uid())
      and m.role = any(p_roles)
  )
  or (
    'owner' = any(p_roles)
    and exists (
      select 1
      from public.organizations o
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
    from public.projects p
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
    from public.projects p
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
    from public.boards b
    join public.projects p on p.id = b.project_id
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
    from public.boards b
    join public.projects p on p.id = b.project_id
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
  from public.nodes n
  where n.id = p_node_id
    and n.deleted_at is null;
$$;

revoke execute on all functions in schema private from public;
grant execute on all functions in schema private to authenticated, service_role;

-- ------------------------------------------------------------
-- Включаем RLS
-- ------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.org_members enable row level security;
alter table public.projects enable row level security;
alter table public.boards enable row level security;
alter table public.columns enable row level security;
alter table public.nodes enable row level security;
alter table public.edges enable row level security;

-- ------------------------------------------------------------
-- profiles
-- ------------------------------------------------------------
create policy profiles_select_authenticated
  on public.profiles for select
  to authenticated
  using (true);

create policy profiles_insert_self
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

create policy profiles_update_self
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ------------------------------------------------------------
-- organizations
-- ------------------------------------------------------------
create policy organizations_select_member
  on public.organizations for select
  to authenticated
  using (
    owner_id = (select auth.uid())
    or private.is_org_member(id)
  );

create policy organizations_insert_self
  on public.organizations for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

create policy organizations_update_admin
  on public.organizations for update
  to authenticated
  using (private.has_org_role(id, array['owner', 'admin']))
  with check (private.has_org_role(id, array['owner', 'admin']));

create policy organizations_delete_owner
  on public.organizations for delete
  to authenticated
  using (private.has_org_role(id, array['owner']));

-- ------------------------------------------------------------
-- org_members
-- ------------------------------------------------------------
create policy org_members_select_member
  on public.org_members for select
  to authenticated
  using (
    private.is_org_member(org_id)
    or user_id = (select auth.uid())
  );

create policy org_members_insert_admin
  on public.org_members for insert
  to authenticated
  with check (
    private.has_org_role(org_id, array['owner', 'admin'])
    and (
      role <> 'owner'
      or private.has_org_role(org_id, array['owner'])
    )
  );

create policy org_members_update_admin
  on public.org_members for update
  to authenticated
  using (private.has_org_role(org_id, array['owner', 'admin']))
  with check (
    private.has_org_role(org_id, array['owner', 'admin'])
    and (
      role <> 'owner'
      or private.has_org_role(org_id, array['owner'])
    )
  );

create policy org_members_delete_admin
  on public.org_members for delete
  to authenticated
  using (private.has_org_role(org_id, array['owner', 'admin']));

-- ------------------------------------------------------------
-- projects
-- ------------------------------------------------------------
create policy projects_select_member
  on public.projects for select
  to authenticated
  using (private.is_org_member(org_id));

create policy projects_insert_writer
  on public.projects for insert
  to authenticated
  with check (private.has_org_role(org_id, array['owner', 'admin', 'member']));

create policy projects_update_writer
  on public.projects for update
  to authenticated
  using (private.has_org_role(org_id, array['owner', 'admin', 'member']))
  with check (private.has_org_role(org_id, array['owner', 'admin', 'member']));

create policy projects_delete_admin
  on public.projects for delete
  to authenticated
  using (private.has_org_role(org_id, array['owner', 'admin']));

-- ------------------------------------------------------------
-- boards
-- ------------------------------------------------------------
create policy boards_select_member
  on public.boards for select
  to authenticated
  using (private.has_project_access(project_id));

create policy boards_insert_writer
  on public.boards for insert
  to authenticated
  with check (private.can_write_project(project_id));

create policy boards_update_writer
  on public.boards for update
  to authenticated
  using (private.can_write_project(project_id))
  with check (private.can_write_project(project_id));

create policy boards_delete_writer
  on public.boards for delete
  to authenticated
  using (private.can_write_project(project_id));

-- ------------------------------------------------------------
-- columns
-- ------------------------------------------------------------
create policy columns_select_member
  on public.columns for select
  to authenticated
  using (private.has_board_access(board_id));

create policy columns_insert_writer
  on public.columns for insert
  to authenticated
  with check (private.can_write_board(board_id));

create policy columns_update_writer
  on public.columns for update
  to authenticated
  using (private.can_write_board(board_id))
  with check (private.can_write_board(board_id));

create policy columns_delete_writer
  on public.columns for delete
  to authenticated
  using (private.can_write_board(board_id));

-- ------------------------------------------------------------
-- nodes
-- ------------------------------------------------------------
create policy nodes_select_member
  on public.nodes for select
  to authenticated
  using (private.has_project_access(project_id));

create policy nodes_insert_writer
  on public.nodes for insert
  to authenticated
  with check (private.can_write_project(project_id));

create policy nodes_update_writer
  on public.nodes for update
  to authenticated
  using (private.can_write_project(project_id))
  with check (private.can_write_project(project_id));

create policy nodes_delete_writer
  on public.nodes for delete
  to authenticated
  using (private.can_write_project(project_id));

-- ------------------------------------------------------------
-- edges
-- ------------------------------------------------------------
create policy edges_select_member
  on public.edges for select
  to authenticated
  using (private.has_project_access(private.node_project_id(source_id)));

create policy edges_insert_writer
  on public.edges for insert
  to authenticated
  with check (
    private.can_write_project(private.node_project_id(source_id))
    and private.can_write_project(private.node_project_id(target_id))
  );

create policy edges_update_writer
  on public.edges for update
  to authenticated
  using (private.can_write_project(private.node_project_id(source_id)))
  with check (
    private.can_write_project(private.node_project_id(source_id))
    and private.can_write_project(private.node_project_id(target_id))
  );

create policy edges_delete_writer
  on public.edges for delete
  to authenticated
  using (private.can_write_project(private.node_project_id(source_id)));

-- ------------------------------------------------------------
-- Гранты (anon доступа к таблицам не получает)
-- ------------------------------------------------------------
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.organizations to authenticated;
grant select, insert, update, delete on public.org_members to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.boards to authenticated;
grant select, insert, update, delete on public.columns to authenticated;
grant select, insert, update, delete on public.nodes to authenticated;
grant select, insert, update, delete on public.edges to authenticated;

grant all on public.profiles to service_role;
grant all on public.organizations to service_role;
grant all on public.org_members to service_role;
grant all on public.projects to service_role;
grant all on public.boards to service_role;
grant all on public.columns to service_role;
grant all on public.nodes to service_role;
grant all on public.edges to service_role;
