-- Настройки диспетчеров и журнал предложений
create table public.agent_configs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  kind text not null check (kind in ('blockers','context','acceptance','decompose','sync','risk','release')),
  name text not null check (btrim(name) <> ''),
  enabled boolean not null default true,
  autonomy int not null default 50 check (autonomy between 0 and 100),
  model text,
  scope text,
  config jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, kind),
  unique (id, project_id)
);
create index agent_configs_creator_idx on public.agent_configs (created_by);
create trigger trg_agent_configs_touch before update on public.agent_configs
  for each row execute function public.touch_updated_at();

create table public.agent_actions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  agent_config_id uuid not null,
  node_id uuid references public.nodes(id) on delete cascade,
  kind text not null check (kind in ('analyze','propose','edit','verify','release')),
  summary text not null check (btrim(summary) <> ''),
  payload jsonb not null default '{}'::jsonb,
  state text not null default 'proposed' check (state in ('proposed','approved','rejected','applied','failed')),
  ai_run_id uuid references public.ai_runs(id) on delete set null,
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  applied_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (agent_config_id, project_id) references public.agent_configs(id, project_id) on delete cascade
);
create index agent_actions_queue_idx on public.agent_actions (project_id, state, created_at desc);
create index agent_actions_config_idx on public.agent_actions (agent_config_id);
create index agent_actions_node_idx on public.agent_actions (node_id);
create index agent_actions_run_idx on public.agent_actions (ai_run_id);
create index agent_actions_decider_idx on public.agent_actions (decided_by);

alter table public.agent_configs enable row level security;
alter table public.agent_actions enable row level security;
create policy configs_read on public.agent_configs for select to authenticated using (private.has_project_access(project_id));
create policy configs_write on public.agent_configs for all to authenticated
  using (private.can_write_project(project_id)) with check (private.can_write_project(project_id));
create policy actions_read on public.agent_actions for select to authenticated using (private.has_project_access(project_id));
create policy actions_insert on public.agent_actions for insert to authenticated
  with check (private.can_write_project(project_id) and state = 'proposed' and decided_by is null and decided_at is null and applied_at is null);
create policy actions_update on public.agent_actions for update to authenticated
  using (private.can_write_project(project_id) and state = 'proposed')
  with check (private.can_write_project(project_id) and state in ('approved','rejected')
    and decided_by = (select auth.uid()) and decided_at is not null);
revoke all on public.agent_configs, public.agent_actions from public, anon, authenticated;
grant select, insert, update, delete on public.agent_configs to authenticated;
grant select, insert, update (state, decided_by, decided_at) on public.agent_actions to authenticated;
grant all on public.agent_configs, public.agent_actions to service_role;

create function private.check_action_project() returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.node_id is not null and not exists (select from public.nodes where id = new.node_id and project_id = new.project_id))
    or (new.ai_run_id is not null and not exists (select from public.ai_runs where id = new.ai_run_id and project_id = new.project_id)) then
    raise exception 'Ссылка за пределами проекта';
  end if;
  return new;
end;
$$;
create trigger trg_action_project before insert or update of project_id, node_id, ai_run_id on public.agent_actions
  for each row execute function private.check_action_project();

-- Проверяем итоговый статус после validate_node, в том числе при смене колонки.
create function private.check_done() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'done' and old.status is distinct from 'done' and exists (
    select from public.get_node_blockers(new.id) where status is distinct from 'done'
  ) then raise exception 'Есть открытые блокеры'; end if;
  return new;
end;
$$;
create trigger trg_check_done after update on public.nodes for each row execute function private.check_done();
revoke execute on function private.check_done(), private.check_action_project() from public, anon, authenticated;

-- Проверка перед привилегированными операциями Edge Functions.
create function public.agent_can_write(p_project uuid) returns boolean language sql stable set search_path = '' as $$
  select private.can_write_project(p_project);
$$;
revoke execute on function public.agent_can_write(uuid) from public, anon;
grant execute on function public.agent_can_write(uuid) to authenticated;

-- Только доверенный сервер привязывает секреты к конкретному репозиторию.
revoke insert, update on public.integrations from authenticated;
grant insert (project_id, provider, repo_owner, repo_name, repo_url, created_by) on public.integrations to authenticated;
grant update (sync_enabled) on public.integrations to authenticated;
create function public.integration_secret(p_id uuid, p_hook boolean) returns text
language sql security definer set search_path = '' as $$
  select s.decrypted_secret from public.integrations i join vault.decrypted_secrets s
    on s.id = case when p_hook then i.webhook_secret_id else i.access_token_secret_id end
  where i.id = p_id and i.sync_enabled;
$$;
revoke execute on function public.integration_secret(uuid,boolean) from public, anon, authenticated;
grant execute on function public.integration_secret(uuid,boolean) to service_role;

-- Один вызов RPC = одна транзакция. Блокировка проекта сериализует повторные импорты.
create index nodes_import_key_idx on public.nodes (project_id, (metadata->>'importKey'));
create function public.materialize_repo(p_project uuid, p_plan jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  board uuid; col uuid; item jsonb; nid uuid; ids jsonb := '{}'; cols jsonb := '{}';
  nb int := 0; nc int := 0; nn int := 0; ne int := 0;
begin
  perform from public.projects where id = p_project for update;
  if not found then raise exception 'Проект не найден'; end if;
  select id into board from public.boards where project_id = p_project and is_default and view_type = 'kanban';
  if board is null then
    insert into public.boards(project_id,name,view_type,is_default)
      values (p_project,left(p_plan#>>'{project,name}',120),'kanban',true) returning id into board;
    nb := 1;
  end if;
  for item in select value from jsonb_array_elements(p_plan->'stages') loop
    select id into col from public.columns where board_id = board and status_key = item->>'key' order by position,id limit 1;
    if col is null then
      insert into public.columns(board_id,name,status_key,position)
        values(board,item->>'name',item->>'key',(item->>'position')::int) returning id into col;
      nc := nc+1;
    end if;
    cols := cols || jsonb_build_object(item->>'key',col);
  end loop;
  for item in select value from jsonb_array_elements(p_plan->'nodes') loop
    if item->>'parent' is not null and not (ids ? (item->>'parent')) then raise exception 'Не найден родитель'; end if;
    select id into nid from public.nodes where project_id = p_project and metadata->>'importKey' = item->>'key' limit 1;
    if nid is null then
      insert into public.nodes(project_id,type,title,content,column_id,parent_id,generated_by_ai,metadata)
        values(p_project,item->>'type',item->>'title',item->>'content',(cols->>(item->>'stage'))::uuid,
          (ids->>(item->>'parent'))::uuid,coalesce((item->>'generatedByAi')::boolean,false),
          jsonb_build_object('importKey',item->>'key','url',item->>'url')) returning id into nid;
      nn := nn+1;
    end if;
    ids := ids || jsonb_build_object(item->>'key',nid);
  end loop;
  for item in select value from jsonb_array_elements(p_plan->'edges') loop
    insert into public.edges(source_id,target_id,relation)
      values((ids->>(item->>'source'))::uuid,(ids->>(item->>'target'))::uuid,item->>'relation') on conflict do nothing;
    if found then ne := ne+1; end if;
  end loop;
  return jsonb_build_object('boards',nb,'columns',nc,'nodes',nn,'edges',ne);
end;
$$;
revoke execute on function public.materialize_repo(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.materialize_repo(uuid,jsonb) to service_role;
