-- ============================================================
-- Git-интеграции: GitHub / GitLab / Gitea / Bitbucket
-- ============================================================

create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  provider text not null
    check (provider in ('github', 'gitlab', 'gitea', 'bitbucket')),
  -- ID репозитория у провайдера (например, у Gitea)
  external_project_id text,
  repo_owner text not null,
  repo_name text not null,
  repo_url text not null,
  -- Ссылки на vault.secrets.id, сами токены в БД не хранятся
  access_token_secret_id uuid,
  webhook_secret_id uuid,
  default_branch text not null default 'main',
  sync_enabled boolean not null default true,
  last_synced_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, provider, repo_owner, repo_name)
);

create index integrations_project_idx on public.integrations (project_id);

create trigger trg_integrations_touch
  before update on public.integrations
  for each row execute function public.touch_updated_at();

-- Линковка узлов графа с сущностями Git
create table public.git_links (
  id uuid primary key default gen_random_uuid(),
  integration_id uuid not null references public.integrations(id) on delete cascade,
  node_id uuid not null references public.nodes(id) on delete cascade,
  external_type text not null check (external_type in (
    'commit', 'pull_request', 'merge_request', 'issue',
    'branch', 'file', 'tag', 'release'
  )),
  external_id text not null,
  external_url text,
  branch text,
  metadata jsonb not null default '{}'::jsonb,
  synced_at timestamptz not null default now(),
  unique (integration_id, external_type, external_id, node_id)
);

create index git_links_node_idx on public.git_links (node_id);
create index git_links_lookup_idx
  on public.git_links (integration_id, external_type, external_id);

-- Журнал вебхуков для идемпотентной обработки доставок
create table public.git_webhook_deliveries (
  id bigserial primary key,
  integration_id uuid references public.integrations(id) on delete cascade,
  provider text not null,
  delivery_id text not null,
  event_type text not null,
  payload jsonb,
  status text not null default 'received'
    check (status in ('received', 'processed', 'failed', 'ignored')),
  error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, delivery_id)
);

create index git_webhook_deliveries_integration_idx
  on public.git_webhook_deliveries (integration_id, received_at desc);

-- ------------------------------------------------------------
-- Хелпер и валидация
-- ------------------------------------------------------------
create or replace function private.integration_project_id(p_integration_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select i.project_id
  from public.integrations i
  where i.id = p_integration_id;
$$;

revoke execute on function private.integration_project_id(uuid) from public;
grant execute on function private.integration_project_id(uuid)
  to authenticated, service_role;

create or replace function public.validate_git_link()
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
  from public.integrations i
  where i.id = new.integration_id;

  select n.project_id into v_node_project
  from public.nodes n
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

create trigger trg_git_links_validate
  before insert or update on public.git_links
  for each row execute function public.validate_git_link();

-- ------------------------------------------------------------
-- RLS
-- ------------------------------------------------------------
alter table public.integrations enable row level security;
alter table public.git_links enable row level security;
alter table public.git_webhook_deliveries enable row level security;

create policy integrations_select_member
  on public.integrations for select
  to authenticated
  using (private.has_project_access(project_id));

create policy integrations_insert_writer
  on public.integrations for insert
  to authenticated
  with check (private.can_write_project(project_id));

create policy integrations_update_writer
  on public.integrations for update
  to authenticated
  using (private.can_write_project(project_id))
  with check (private.can_write_project(project_id));

create policy integrations_delete_writer
  on public.integrations for delete
  to authenticated
  using (private.can_write_project(project_id));

create policy git_links_select_member
  on public.git_links for select
  to authenticated
  using (
    private.has_project_access(
      private.integration_project_id(integration_id)
    )
  );

create policy git_links_insert_writer
  on public.git_links for insert
  to authenticated
  with check (
    private.can_write_project(
      private.integration_project_id(integration_id)
    )
  );

create policy git_links_update_writer
  on public.git_links for update
  to authenticated
  using (
    private.can_write_project(
      private.integration_project_id(integration_id)
    )
  )
  with check (
    private.can_write_project(
      private.integration_project_id(integration_id)
    )
  );

create policy git_links_delete_writer
  on public.git_links for delete
  to authenticated
  using (
    private.can_write_project(
      private.integration_project_id(integration_id)
    )
  );

-- Доставки вебхуков читают участники проекта; пишет только service_role
create policy git_webhook_deliveries_select_member
  on public.git_webhook_deliveries for select
  to authenticated
  using (
    integration_id is not null
    and private.has_project_access(
      private.integration_project_id(integration_id)
    )
  );

-- ------------------------------------------------------------
-- Гранты
-- ------------------------------------------------------------
grant select, insert, update, delete on public.integrations to authenticated;
grant select, insert, update, delete on public.git_links to authenticated;
grant select on public.git_webhook_deliveries to authenticated;

grant all on public.integrations to service_role;
grant all on public.git_links to service_role;
grant all on public.git_webhook_deliveries to service_role;
grant usage, select on sequence public.git_webhook_deliveries_id_seq to service_role;
