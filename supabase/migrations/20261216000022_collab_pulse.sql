-- ============================================================
-- Пульс проекта — коммуникационная ткань NodiFly.
--
-- Не отдельный чат, а контекстные нити вокруг любой сущности:
-- задачи, узла карты, файла, коммита, инсайта или проекта.
-- Плюс уникальные механики:
--   • решения, которые резонируют на связанные сущности;
--   • круги (huddle) с голосованием и AI-протоколом;
--   • эстафеты — передача контекста с подтверждением;
--   • живое присутствие и фокус участника;
--   • проектные роли и специальные права;
--   • приглашения по ссылке с ролью и правами.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Проектные роли и специальные права
-- ------------------------------------------------------------
create table collab.project_members (
  project_id uuid not null references workspace.projects(id) on delete cascade,
  user_id uuid not null references identity.profiles(id) on delete cascade,
  org_id uuid not null,
  role text not null default 'builder'
    check (role in ('owner', 'admin', 'architect', 'builder', 'reviewer', 'observer')),
  permissions text[] not null default '{}'::text[]
    check (permissions <@ array[
      'invite', 'manage_roles', 'resolve_decisions',
      'call_huddle', 'handoff', 'moderate'
    ]::text[]),
  invited_by uuid references identity.profiles(id) on delete set null,
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id),
  constraint project_members_project_org_fkey
    foreign key (project_id, org_id)
    references workspace.projects (id, org_id) on delete cascade
);

create index project_members_org_user_idx on collab.project_members (org_id, user_id);
create index project_members_project_role_idx on collab.project_members (project_id, role);

-- Бэкфилл: существующие участники организации становятся участниками её проектов
insert into collab.project_members (project_id, user_id, org_id, role, permissions)
select
  p.id,
  m.user_id,
  p.org_id,
  case m.role
    when 'owner' then 'owner'
    when 'admin' then 'admin'
    when 'viewer' then 'observer'
    else 'builder'
  end,
  '{}'::text[]
from workspace.projects p
join identity.org_members m on m.org_id = p.org_id
on conflict (project_id, user_id) do nothing;

-- ------------------------------------------------------------
-- 2. Приглашения
-- ------------------------------------------------------------
create table collab.invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  project_id uuid not null references workspace.projects(id) on delete cascade,
  email text not null check (position('@' in email) > 1),
  display_name text,
  role text not null default 'builder'
    check (role in ('admin', 'architect', 'builder', 'reviewer', 'observer')),
  permissions text[] not null default '{}'::text[]
    check (permissions <@ array[
      'invite', 'manage_roles', 'resolve_decisions',
      'call_huddle', 'handoff', 'moderate'
    ]::text[]),
  token text not null unique
    default encode(extensions.gen_random_bytes(16), 'hex'),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'revoked', 'expired')),
  invited_by uuid references identity.profiles(id) on delete set null,
  accepted_by uuid references identity.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  constraint invitations_project_org_fkey
    foreign key (project_id, org_id)
    references workspace.projects (id, org_id) on delete cascade
);

create index invitations_project_status_idx on collab.invitations (project_id, status);
create index invitations_org_email_idx on collab.invitations (org_id, lower(email));

-- ------------------------------------------------------------
-- 3. Нити, сообщения, реакции
-- ------------------------------------------------------------
create table collab.threads (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  project_id uuid not null references workspace.projects(id) on delete cascade,
  anchor_type text not null
    check (anchor_type in ('project', 'task', 'map', 'insight', 'route', 'file', 'commit', 'doc')),
  anchor_id text not null check (btrim(anchor_id) <> ''),
  anchor_key text not null check (btrim(anchor_key) <> ''),
  anchor_label text not null check (btrim(anchor_label) <> ''),
  anchor_path text,
  anchor_meta text,
  title text not null check (length(btrim(title)) between 1 and 160),
  kind text not null default 'discussion'
    check (kind in ('discussion', 'question', 'decision', 'signal')),
  status text not null default 'open'
    check (status in ('open', 'resolved', 'archived')),
  created_by uuid references identity.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_message_at timestamptz,
  constraint threads_project_org_fkey
    foreign key (project_id, org_id)
    references workspace.projects (id, org_id) on delete cascade,
  constraint threads_id_org_key unique (id, org_id)
);

create index threads_project_anchor_idx
  on collab.threads (project_id, anchor_key, last_message_at desc);
create index threads_project_updated_idx on collab.threads (project_id, updated_at desc);

create table collab.messages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  project_id uuid not null references workspace.projects(id) on delete cascade,
  thread_id uuid not null,
  author_id uuid references identity.profiles(id) on delete set null,
  kind text not null default 'message'
    check (kind in ('message', 'question', 'decision', 'signal', 'handoff', 'system')),
  body text not null check (length(btrim(body)) > 0),
  reply_to uuid references collab.messages(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  constraint messages_thread_org_fkey
    foreign key (thread_id, org_id)
    references collab.threads (id, org_id) on delete cascade,
  constraint messages_id_org_key unique (id, org_id)
);

create index messages_thread_created_idx
  on collab.messages (thread_id, created_at) where deleted_at is null;
create index messages_project_created_idx
  on collab.messages (org_id, project_id, created_at desc) where deleted_at is null;

create table collab.message_reactions (
  message_id uuid not null,
  user_id uuid not null references identity.profiles(id) on delete cascade,
  emoji text not null check (length(emoji) between 1 and 16),
  org_id uuid not null,
  project_id uuid not null references workspace.projects(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji),
  constraint message_reactions_message_fkey
    foreign key (message_id, org_id)
    references collab.messages (id, org_id) on delete cascade,
  constraint message_reactions_project_org_fkey
    foreign key (project_id, org_id)
    references workspace.projects (id, org_id) on delete cascade
);

create index message_reactions_message_idx on collab.message_reactions (message_id);

-- ------------------------------------------------------------
-- 4. Решения с резонансом
-- ------------------------------------------------------------
create table collab.decisions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  project_id uuid not null references workspace.projects(id) on delete cascade,
  thread_id uuid not null,
  message_id uuid not null,
  anchor_type text not null,
  anchor_id text not null,
  anchor_key text not null,
  anchor_label text not null,
  title text not null check (length(btrim(title)) between 1 and 200),
  status text not null default 'active'
    check (status in ('proposed', 'active', 'superseded', 'rejected')),
  resolved_by uuid references identity.profiles(id) on delete set null,
  resolved_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  constraint decisions_thread_fkey
    foreign key (thread_id, org_id)
    references collab.threads (id, org_id) on delete cascade,
  constraint decisions_message_fkey
    foreign key (message_id, org_id)
    references collab.messages (id, org_id) on delete cascade,
  constraint decisions_project_org_fkey
    foreign key (project_id, org_id)
    references workspace.projects (id, org_id) on delete cascade
);

create index decisions_project_status_idx
  on collab.decisions (project_id, status, resolved_at desc);
create index decisions_anchor_idx on collab.decisions (project_id, anchor_key);

-- ------------------------------------------------------------
-- 5. Круги (huddle) с голосованием
-- ------------------------------------------------------------
create table collab.huddles (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  project_id uuid not null references workspace.projects(id) on delete cascade,
  thread_id uuid references collab.threads(id) on delete set null,
  anchor_type text not null,
  anchor_id text not null,
  anchor_key text not null,
  anchor_label text not null,
  title text not null check (length(btrim(title)) between 1 and 160),
  agenda text not null default '',
  status text not null default 'open'
    check (status in ('open', 'closed', 'cancelled')),
  created_by uuid references identity.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  closes_at timestamptz not null default (now() + interval '5 minutes'),
  closed_at timestamptz,
  outcome_decision_id uuid references collab.decisions(id) on delete set null,
  constraint huddles_project_org_fkey
    foreign key (project_id, org_id)
    references workspace.projects (id, org_id) on delete cascade
);

create index huddles_project_status_idx on collab.huddles (project_id, status, created_at desc);

create table collab.huddle_participants (
  huddle_id uuid not null references collab.huddles(id) on delete cascade,
  user_id uuid not null references identity.profiles(id) on delete cascade,
  org_id uuid not null,
  project_id uuid not null references workspace.projects(id) on delete cascade,
  vote text check (vote in ('yes', 'no', 'abstain')),
  joined_at timestamptz not null default now(),
  primary key (huddle_id, user_id)
);

create index huddle_participants_project_idx on collab.huddle_participants (project_id, user_id);

-- ------------------------------------------------------------
-- 6. Живое присутствие и фокус
-- ------------------------------------------------------------
create table collab.presence (
  project_id uuid not null references workspace.projects(id) on delete cascade,
  user_id uuid not null references identity.profiles(id) on delete cascade,
  org_id uuid not null,
  status text not null default 'online'
    check (status in ('online', 'focus', 'away', 'dnd')),
  focus_key text,
  focus_label text,
  updated_at timestamptz not null default now(),
  primary key (project_id, user_id),
  constraint presence_project_org_fkey
    foreign key (project_id, org_id)
    references workspace.projects (id, org_id) on delete cascade
);

create index presence_project_status_idx on collab.presence (project_id, status);

-- ------------------------------------------------------------
-- 7. Эстафеты — передача контекста
-- ------------------------------------------------------------
create table collab.handoffs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  project_id uuid not null references workspace.projects(id) on delete cascade,
  thread_id uuid references collab.threads(id) on delete set null,
  anchor_type text not null,
  anchor_id text not null,
  anchor_key text not null,
  anchor_label text not null,
  from_user_id uuid not null references identity.profiles(id) on delete cascade,
  to_user_id uuid not null references identity.profiles(id) on delete cascade,
  note text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'done')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  check (from_user_id <> to_user_id),
  constraint handoffs_project_org_fkey
    foreign key (project_id, org_id)
    references workspace.projects (id, org_id) on delete cascade
);

create index handoffs_project_status_idx on collab.handoffs (project_id, status, created_at desc);
create index handoffs_to_user_idx on collab.handoffs (to_user_id, status);

-- ------------------------------------------------------------
-- 8. Триггеры: org_id/project_id и служебные поля
-- ------------------------------------------------------------
create or replace function private.assign_pulse_thread_refs()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
  v_project uuid;
begin
  select t.org_id, t.project_id into v_org, v_project
  from collab.threads t
  where t.id = new.thread_id;

  if v_org is null then
    raise exception 'Thread % not found', new.thread_id using errcode = '23503';
  end if;

  new.org_id := v_org;
  new.project_id := v_project;
  return new;
end;
$$;

create or replace function private.assign_pulse_reaction_refs()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
  v_project uuid;
begin
  select m.org_id, m.project_id into v_org, v_project
  from collab.messages m
  where m.id = new.message_id;

  if v_org is null then
    raise exception 'Message % not found', new.message_id using errcode = '23503';
  end if;

  new.org_id := v_org;
  new.project_id := v_project;
  return new;
end;
$$;

create or replace function private.assign_pulse_huddle_refs()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
  v_project uuid;
begin
  select h.org_id, h.project_id into v_org, v_project
  from collab.huddles h
  where h.id = new.huddle_id;

  if v_org is null then
    raise exception 'Huddle % not found', new.huddle_id using errcode = '23503';
  end if;

  new.org_id := v_org;
  new.project_id := v_project;
  return new;
end;
$$;

create or replace function private.touch_pulse_thread()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update collab.threads
  set last_message_at = greatest(coalesce(last_message_at, new.created_at), new.created_at),
      updated_at = now()
  where id = new.thread_id;
  return new;
end;
$$;

-- Новый проект сразу получает участников из организации
create or replace function private.add_project_org_members()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into collab.project_members (project_id, user_id, org_id, role, permissions)
  select
    new.id,
    m.user_id,
    new.org_id,
    case m.role
      when 'owner' then 'owner'
      when 'admin' then 'admin'
      when 'viewer' then 'observer'
      else 'builder'
    end,
    '{}'::text[]
  from identity.org_members m
  where m.org_id = new.org_id
  on conflict (project_id, user_id) do nothing;
  return new;
end;
$$;

revoke execute on function private.assign_pulse_thread_refs() from public, anon, authenticated;
revoke execute on function private.assign_pulse_reaction_refs() from public, anon, authenticated;
revoke execute on function private.assign_pulse_huddle_refs() from public, anon, authenticated;
revoke execute on function private.touch_pulse_thread() from public, anon, authenticated;
revoke execute on function private.add_project_org_members() from public, anon, authenticated;

create trigger trg_projects_add_org_members
  after insert on workspace.projects
  for each row execute function private.add_project_org_members();

create trigger trg_project_members_00_org
  before insert or update of project_id, org_id on collab.project_members
  for each row execute function private.assign_project_org();

create trigger trg_invitations_00_org
  before insert or update of project_id, org_id on collab.invitations
  for each row execute function private.assign_project_org();

create trigger trg_threads_00_org
  before insert or update of project_id, org_id on collab.threads
  for each row execute function private.assign_project_org();

create trigger trg_threads_touch
  before update on collab.threads
  for each row execute function private.touch_updated_at();

create trigger trg_messages_00_refs
  before insert or update of thread_id, org_id, project_id on collab.messages
  for each row execute function private.assign_pulse_thread_refs();

create trigger trg_messages_thread_touch
  after insert on collab.messages
  for each row execute function private.touch_pulse_thread();

create trigger trg_message_reactions_00_refs
  before insert or update of message_id, org_id, project_id on collab.message_reactions
  for each row execute function private.assign_pulse_reaction_refs();

create trigger trg_decisions_00_refs
  before insert or update of thread_id, org_id, project_id on collab.decisions
  for each row execute function private.assign_pulse_thread_refs();

create trigger trg_huddles_00_org
  before insert or update of project_id, org_id on collab.huddles
  for each row execute function private.assign_project_org();

create trigger trg_huddle_participants_00_refs
  before insert or update of huddle_id, org_id, project_id on collab.huddle_participants
  for each row execute function private.assign_pulse_huddle_refs();

create trigger trg_presence_00_org
  before insert or update of project_id, org_id on collab.presence
  for each row execute function private.assign_project_org();

create trigger trg_presence_touch
  before update on collab.presence
  for each row execute function private.touch_updated_at();

create trigger trg_handoffs_00_org
  before insert or update of project_id, org_id on collab.handoffs
  for each row execute function private.assign_project_org();

-- ------------------------------------------------------------
-- 9. Хелперы ролей и прав (RLS-безопасные, security definer)
-- ------------------------------------------------------------
create or replace function private.pulse_role(p_project_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select pm.role
      from collab.project_members pm
      where pm.project_id = p_project_id
        and pm.user_id = (select auth.uid())
    ),
    (
      select case m.role
        when 'owner' then 'owner'
        when 'admin' then 'admin'
        when 'viewer' then 'observer'
        else 'builder'
      end
      from workspace.projects p
      join identity.org_members m on m.org_id = p.org_id
      where p.id = p_project_id
        and p.deleted_at is null
        and m.user_id = (select auth.uid())
    )
  );
$$;

create or replace function private.pulse_can(p_project_id uuid, p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1
      from workspace.projects p
      where p.id = p_project_id
        and p.deleted_at is null
        and private.has_org_role(p.org_id, array['owner', 'admin'])
    )
    or coalesce(
      (
        select case
          when pm.role in ('owner', 'admin') then true
          when pm.role = 'architect' then p_permission in ('resolve_decisions', 'call_huddle', 'handoff')
          when pm.role = 'builder' then p_permission = 'handoff'
          else false
        end or p_permission = any(pm.permissions)
        from collab.project_members pm
        where pm.project_id = p_project_id
          and pm.user_id = (select auth.uid())
      ),
      false
    );
$$;

create or replace function private.pulse_can_write(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.pulse_role(p_project_id) in ('owner', 'admin', 'architect', 'builder', 'reviewer');
$$;

create or replace function private.pulse_can_read(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_project_access(p_project_id)
    or exists (
      select 1
      from collab.project_members pm
      where pm.project_id = p_project_id
        and pm.user_id = (select auth.uid())
    );
$$;

revoke execute on function private.pulse_role(uuid) from public, anon;
revoke execute on function private.pulse_can(uuid, text) from public, anon;
revoke execute on function private.pulse_can_write(uuid) from public, anon;
revoke execute on function private.pulse_can_read(uuid) from public, anon;
grant execute on function private.pulse_role(uuid) to authenticated, service_role;
grant execute on function private.pulse_can(uuid, text) to authenticated, service_role;
grant execute on function private.pulse_can_write(uuid) to authenticated, service_role;
grant execute on function private.pulse_can_read(uuid) to authenticated, service_role;

-- ------------------------------------------------------------
-- 10. RLS
-- ------------------------------------------------------------
alter table collab.project_members enable row level security;
alter table collab.invitations enable row level security;
alter table collab.threads enable row level security;
alter table collab.messages enable row level security;
alter table collab.message_reactions enable row level security;
alter table collab.decisions enable row level security;
alter table collab.huddles enable row level security;
alter table collab.huddle_participants enable row level security;
alter table collab.presence enable row level security;
alter table collab.handoffs enable row level security;

-- project_members
create policy project_members_select_member
  on collab.project_members for select to authenticated
  using (private.pulse_can_read(project_id));
create policy project_members_insert_manager
  on collab.project_members for insert to authenticated
  with check (private.pulse_can(project_id, 'manage_roles'));
create policy project_members_update_manager
  on collab.project_members for update to authenticated
  using (private.pulse_can(project_id, 'manage_roles'))
  with check (private.pulse_can(project_id, 'manage_roles'));
create policy project_members_delete_manager
  on collab.project_members for delete to authenticated
  using (private.pulse_can(project_id, 'manage_roles'));

-- invitations
create policy invitations_select_manager
  on collab.invitations for select to authenticated
  using (private.pulse_can(project_id, 'invite') or private.pulse_can(project_id, 'manage_roles'));
create policy invitations_insert_manager
  on collab.invitations for insert to authenticated
  with check (private.pulse_can(project_id, 'invite'));
create policy invitations_update_manager
  on collab.invitations for update to authenticated
  using (private.pulse_can(project_id, 'invite') or private.pulse_can(project_id, 'manage_roles'))
  with check (private.pulse_can(project_id, 'invite') or private.pulse_can(project_id, 'manage_roles'));
create policy invitations_delete_manager
  on collab.invitations for delete to authenticated
  using (private.pulse_can(project_id, 'invite') or private.pulse_can(project_id, 'manage_roles'));

-- threads
create policy threads_select_member
  on collab.threads for select to authenticated
  using (private.pulse_can_read(project_id));
create policy threads_insert_writer
  on collab.threads for insert to authenticated
  with check (private.pulse_can_write(project_id));
create policy threads_update_writer
  on collab.threads for update to authenticated
  using (private.pulse_can_write(project_id))
  with check (private.pulse_can_write(project_id));
create policy threads_delete_writer
  on collab.threads for delete to authenticated
  using (private.pulse_can_write(project_id));

-- messages
create policy messages_select_member
  on collab.messages for select to authenticated
  using (private.pulse_can_read(project_id));
create policy messages_insert_writer
  on collab.messages for insert to authenticated
  with check (private.pulse_can_write(project_id));
create policy messages_update_author
  on collab.messages for update to authenticated
  using (author_id = (select auth.uid()) or private.pulse_can(project_id, 'moderate'))
  with check (author_id = (select auth.uid()) or private.pulse_can(project_id, 'moderate'));
create policy messages_delete_author
  on collab.messages for delete to authenticated
  using (author_id = (select auth.uid()) or private.pulse_can(project_id, 'moderate'));

-- message_reactions
create policy message_reactions_select_member
  on collab.message_reactions for select to authenticated
  using (private.pulse_can_read(project_id));
create policy message_reactions_insert_writer
  on collab.message_reactions for insert to authenticated
  with check (private.pulse_can_write(project_id) and user_id = (select auth.uid()));
create policy message_reactions_delete_writer
  on collab.message_reactions for delete to authenticated
  using (user_id = (select auth.uid()) or private.pulse_can(project_id, 'moderate'));

-- decisions
create policy decisions_select_member
  on collab.decisions for select to authenticated
  using (private.pulse_can_read(project_id));
create policy decisions_insert_writer
  on collab.decisions for insert to authenticated
  with check (
    private.pulse_can_write(project_id)
    and (status = 'proposed' or private.pulse_can(project_id, 'resolve_decisions'))
  );
create policy decisions_update_resolver
  on collab.decisions for update to authenticated
  using (private.pulse_can(project_id, 'resolve_decisions'))
  with check (private.pulse_can(project_id, 'resolve_decisions'));
create policy decisions_delete_resolver
  on collab.decisions for delete to authenticated
  using (private.pulse_can(project_id, 'resolve_decisions'));

-- huddles
create policy huddles_select_member
  on collab.huddles for select to authenticated
  using (private.pulse_can_read(project_id));
create policy huddles_insert_caller
  on collab.huddles for insert to authenticated
  with check (private.pulse_can(project_id, 'call_huddle'));
create policy huddles_update_caller
  on collab.huddles for update to authenticated
  using (private.pulse_can(project_id, 'call_huddle'))
  with check (private.pulse_can(project_id, 'call_huddle'));
create policy huddles_delete_caller
  on collab.huddles for delete to authenticated
  using (private.pulse_can(project_id, 'call_huddle'));

-- huddle_participants
create policy huddle_participants_select_member
  on collab.huddle_participants for select to authenticated
  using (private.pulse_can_read(project_id));
create policy huddle_participants_insert_self
  on collab.huddle_participants for insert to authenticated
  with check (private.pulse_can_write(project_id) and user_id = (select auth.uid()));
create policy huddle_participants_update_self
  on collab.huddle_participants for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy huddle_participants_delete_self
  on collab.huddle_participants for delete to authenticated
  using (user_id = (select auth.uid()) or private.pulse_can(project_id, 'call_huddle'));

-- presence
create policy presence_select_member
  on collab.presence for select to authenticated
  using (private.pulse_can_read(project_id));
create policy presence_insert_self
  on collab.presence for insert to authenticated
  with check (private.pulse_can_read(project_id) and user_id = (select auth.uid()));
create policy presence_update_self
  on collab.presence for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy presence_delete_self
  on collab.presence for delete to authenticated
  using (user_id = (select auth.uid()));

-- handoffs
create policy handoffs_select_member
  on collab.handoffs for select to authenticated
  using (private.pulse_can_read(project_id));
create policy handoffs_insert_sender
  on collab.handoffs for insert to authenticated
  with check (
    private.pulse_can(project_id, 'handoff')
    and from_user_id = (select auth.uid())
  );
create policy handoffs_update_participant
  on collab.handoffs for update to authenticated
  using (
    from_user_id = (select auth.uid())
    or to_user_id = (select auth.uid())
    or private.pulse_can(project_id, 'handoff')
  )
  with check (
    from_user_id = (select auth.uid())
    or to_user_id = (select auth.uid())
    or private.pulse_can(project_id, 'handoff')
  );
create policy handoffs_delete_sender
  on collab.handoffs for delete to authenticated
  using (from_user_id = (select auth.uid()));

-- ------------------------------------------------------------
-- 11. RPC: приглашения
-- ------------------------------------------------------------
create or replace function public.create_project_invite(
  p_project_id uuid,
  p_email text,
  p_display_name text default null,
  p_role text default 'builder',
  p_permissions text[] default '{}'::text[]
)
returns table (id uuid, token text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_org uuid;
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_role text := coalesce(nullif(btrim(p_role), ''), 'builder');
  v_id uuid;
  v_token text;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not private.pulse_can(p_project_id, 'invite') then
    raise exception 'Invite permission required' using errcode = '42501';
  end if;

  if position('@' in v_email) <= 1 then
    raise exception 'Valid email required' using errcode = '23514';
  end if;

  if v_role not in ('admin', 'architect', 'builder', 'reviewer', 'observer') then
    raise exception 'Invalid invite role' using errcode = '23514';
  end if;

  if not coalesce(p_permissions, '{}'::text[]) <@ array[
    'invite', 'manage_roles', 'resolve_decisions',
    'call_huddle', 'handoff', 'moderate'
  ]::text[] then
    raise exception 'Unknown permission' using errcode = '23514';
  end if;

  select p.org_id into v_org
  from workspace.projects p
  where p.id = p_project_id and p.deleted_at is null;

  if v_org is null then
    raise exception 'Project not found' using errcode = '23503';
  end if;

  insert into collab.invitations (
    org_id, project_id, email, display_name, role, permissions, invited_by
  )
  values (
    v_org, p_project_id, v_email, nullif(btrim(coalesce(p_display_name, '')), ''),
    v_role, coalesce(p_permissions, '{}'::text[]), v_uid
  )
  returning collab.invitations.id, collab.invitations.token into v_id, v_token;

  return query select v_id, v_token;
end;
$$;

create or replace function public.project_invite_by_token(p_token text)
returns table (
  id uuid,
  project_id uuid,
  project_name text,
  email text,
  display_name text,
  role text,
  permissions text[],
  status text,
  expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    i.id,
    i.project_id,
    p.name,
    i.email,
    i.display_name,
    i.role,
    i.permissions,
    i.status,
    i.expires_at
  from collab.invitations i
  join workspace.projects p on p.id = i.project_id
  where i.token = p_token
  limit 1;
$$;

create or replace function public.accept_project_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_inv collab.invitations%rowtype;
  v_email text;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_inv
  from collab.invitations i
  where i.token = p_token
  for update;

  if not found then
    raise exception 'Invitation not found' using errcode = '23503';
  end if;

  if v_inv.status <> 'pending' or v_inv.expires_at <= now() then
    raise exception 'Invitation is not active' using errcode = '23514';
  end if;

  select lower(u.email) into v_email
  from auth.users u
  where u.id = v_uid;

  if v_email is null or v_email <> lower(v_inv.email) then
    raise exception 'Invitation email mismatch' using errcode = '42501';
  end if;

  insert into identity.org_members (org_id, user_id, role)
  values (
    v_inv.org_id,
    v_uid,
    case v_inv.role
      when 'admin' then 'admin'
      when 'observer' then 'viewer'
      else 'member'
    end
  )
  on conflict (org_id, user_id) do nothing;

  insert into collab.project_members (
    project_id, user_id, org_id, role, permissions, invited_by
  )
  values (
    v_inv.project_id, v_uid, v_inv.org_id, v_inv.role,
    v_inv.permissions, v_inv.invited_by
  )
  on conflict (project_id, user_id) do update
  set role = excluded.role,
      permissions = excluded.permissions,
      invited_by = excluded.invited_by,
      joined_at = now();

  update collab.invitations
  set status = 'accepted',
      accepted_by = v_uid,
      accepted_at = now()
  where id = v_inv.id;

  return v_inv.project_id;
end;
$$;

revoke execute on function public.create_project_invite(uuid, text, text, text, text[]) from public, anon;
revoke execute on function public.project_invite_by_token(text) from public, anon;
revoke execute on function public.accept_project_invite(text) from public, anon;
grant execute on function public.create_project_invite(uuid, text, text, text, text[]) to authenticated, service_role;
grant execute on function public.project_invite_by_token(text) to authenticated, service_role;
grant execute on function public.accept_project_invite(text) to authenticated, service_role;

-- ------------------------------------------------------------
-- 12. Гранты
-- ------------------------------------------------------------
revoke all on
  collab.project_members,
  collab.invitations,
  collab.threads,
  collab.messages,
  collab.message_reactions,
  collab.decisions,
  collab.huddles,
  collab.huddle_participants,
  collab.presence,
  collab.handoffs
from public, anon, authenticated;

grant select, insert, update, delete on
  collab.project_members,
  collab.invitations,
  collab.threads,
  collab.messages,
  collab.message_reactions,
  collab.decisions,
  collab.huddles,
  collab.huddle_participants,
  collab.presence,
  collab.handoffs
to authenticated;

grant all on
  collab.project_members,
  collab.invitations,
  collab.threads,
  collab.messages,
  collab.message_reactions,
  collab.decisions,
  collab.huddles,
  collab.huddle_participants,
  collab.presence,
  collab.handoffs
to service_role;
