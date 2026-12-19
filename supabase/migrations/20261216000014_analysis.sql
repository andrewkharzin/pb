-- Наблюдения сохраняются отдельно от решений пользователя и задач.
create table public.analysis_findings (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  node_id uuid references public.nodes(id) on delete set null,
  kind text not null check (kind in ('vulnerability','debt','weak_dependency','dead_code','missing_test','outdated_dep','insecure_config')),
  severity text not null check (severity in ('info','low','medium','high','critical')),
  title text not null check (btrim(title) <> ''),
  detail text,
  evidence jsonb not null default '{}',
  suggested_action text,
  state text not null default 'open' check (state in ('open','accepted','dismissed','fixed')),
  ai_run_id uuid references public.ai_runs(id) on delete set null,
  created_at timestamptz not null default now()
);
create index findings_queue_idx on public.analysis_findings(project_id,state,severity);
create index findings_node_idx on public.analysis_findings(node_id);
create index findings_run_idx on public.analysis_findings(ai_run_id);

create table public.dependency_entries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  version text,
  ecosystem text not null check (ecosystem in ('npm','pip','go','cargo','composer','other')),
  scope text not null check (scope in ('runtime','dev','peer')),
  parent_id uuid,
  weak boolean not null default false,
  reason text,
  evidence jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique(project_id,id),
  foreign key(project_id,parent_id) references public.dependency_entries(project_id,id) on delete cascade,
  check (parent_id <> id)
);
create index dependency_entries_project_idx on public.dependency_entries(project_id,parent_id);

alter table public.analysis_findings enable row level security;
alter table public.dependency_entries enable row level security;
revoke all on public.analysis_findings, public.dependency_entries from public, anon, authenticated;
grant select, insert, update on public.analysis_findings, public.dependency_entries to authenticated;
grant all on public.analysis_findings, public.dependency_entries to service_role;

create policy findings_read on public.analysis_findings for select to authenticated
  using (private.has_project_access(project_id));
create policy findings_add on public.analysis_findings for insert to authenticated
  with check (private.can_write_project(project_id));
create policy findings_edit on public.analysis_findings for update to authenticated
  using (private.can_write_project(project_id)) with check (private.can_write_project(project_id));
create policy dependencies_read on public.dependency_entries for select to authenticated
  using (private.has_project_access(project_id));
create policy dependencies_add on public.dependency_entries for insert to authenticated
  with check (private.can_write_project(project_id));
create policy dependencies_edit on public.dependency_entries for update to authenticated
  using (private.can_write_project(project_id)) with check (private.can_write_project(project_id));

-- Запрещаем перенос между проектами и привязку чужих узлов и запусков.
create function private.check_analysis_project() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.project_id <> old.project_id then raise exception 'Нельзя сменить проект'; end if;
  if tg_table_name = 'analysis_findings' then
    if new.node_id is not null and not exists (select from public.nodes where id = new.node_id and project_id = new.project_id)
      then raise exception 'Узел вне проекта'; end if;
    if new.ai_run_id is not null and not exists (select from public.ai_runs where id = new.ai_run_id and project_id = new.project_id)
      then raise exception 'Запуск вне проекта'; end if;
  end if;
  return new;
end;
$$;
revoke execute on function private.check_analysis_project() from public, anon, authenticated;
create trigger trg_finding_project before insert or update of project_id,node_id,ai_run_id on public.analysis_findings
  for each row execute function private.check_analysis_project();
create trigger trg_dependency_project before update of project_id on public.dependency_entries
  for each row execute function private.check_analysis_project();

-- Повторное нажатие возвращает ту же задачу даже при параллельных запросах.
create function public.finding_to_task(p_finding uuid) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare f public.analysis_findings%rowtype; nid uuid;
begin
  select * into f from public.analysis_findings where id = p_finding for update;
  if not found or private.can_write_project(f.project_id) is not true then
    raise exception 'Нет доступа к наблюдению' using errcode = '42501';
  end if;
  if f.node_id is not null then return f.node_id; end if;
  insert into public.nodes(project_id,type,title,content)
    values (f.project_id,'task',f.title,concat_ws(E'\n\n',f.detail,jsonb_pretty(f.evidence))) returning id into nid;
  update public.analysis_findings set node_id = nid where id = f.id;
  return nid;
end;
$$;
revoke execute on function public.finding_to_task(uuid) from public, anon;
grant execute on function public.finding_to_task(uuid) to authenticated, service_role;
