-- ============================================================
-- Пользовательские поддомены: voronov83.nodifly.dev
--
-- Модель:
--   * identity.subdomains — единый реестр имён для профилей И организаций:
--     поддомен один на корне домена, поэтому профиль и организация делят одно
--     пространство имён, а primary key даёт уникальность и защиту от гонок
--     на уровне БД (а не только в приложении).
--   * private.reserved_subdomains — имена, которые никогда не выдаём.
--   * BEFORE-триггер нормализует/подбирает имя, AFTER-триггер регистрирует его.
--   * Поддомен опционален: пусто -> генерируется из username/slug.
-- ============================================================

-- Метка DNS (RFC 1123): нижний регистр, a-z/0-9/дефис, без дефиса по краям.
-- Минимальная длина для пользователя проверяется в private.is_valid_subdomain.
create domain private.subdomain_label as text
  check (
    value = lower(value)
    and value ~ '^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$'
  );

-- Колонки необязательные (null -> поддомен подберётся триггером)
alter table identity.profiles
  add column subdomain private.subdomain_label;

alter table identity.organizations
  add column subdomain private.subdomain_label;

create table private.reserved_subdomains (
  name private.subdomain_label primary key
);

insert into private.reserved_subdomains (name) values
  ('account'), ('accounts'), ('admin'), ('api'), ('app'), ('assets'),
  ('auth'), ('backup'), ('billing'), ('blog'), ('board'), ('boards'),
  ('build'), ('cdn'), ('ci'), ('collab'), ('console'), ('cron'),
  ('dashboard'), ('db'), ('deploy'), ('dev'), ('dns'), ('docs'),
  ('email'), ('files'), ('ftp'), ('functions'), ('git'), ('grafana'),
  ('graph'), ('graphql'), ('health'), ('help'), ('imap'), ('img'),
  ('images'), ('internal'), ('intranet'), ('invoice'), ('invite'), ('log'),
  ('login'), ('logs'), ('mail'), ('media'), ('metrics'), ('monitoring'),
  ('mx'), ('news'), ('nodifly'), ('ns'), ('ns1'), ('ns2'),
  ('oauth'), ('onboarding'), ('org'), ('organizations'), ('pay'), ('payment'),
  ('payments'), ('pop'), ('postgres'), ('preview'), ('private'), ('projects'),
  ('prometheus'), ('proxy'), ('public'), ('queue'), ('register'), ('realtime'),
  ('release'), ('rest'), ('sandbox'), ('security'), ('sentry'), ('settings'),
  ('signin'), ('signup'), ('slack'), ('smtp'), ('sso'), ('staging'),
  ('static'), ('status'), ('storage'), ('support'), ('supabase'), ('telegram'),
  ('test'), ('testing'), ('user'), ('users'), ('verify'), ('webhook'),
  ('webhooks'), ('webmail'), ('workspace'), ('www');

-- Реестр занятых имён: одна запись на профиль или организацию
create table identity.subdomains (
  name private.subdomain_label primary key,
  kind text not null check (kind in ('profile', 'organization')),
  profile_id uuid references identity.profiles(id) on delete cascade,
  organization_id uuid references identity.organizations(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (profile_id),
  unique (organization_id),
  constraint subdomains_target_ck check (
    (kind = 'profile' and profile_id is not null and organization_id is null)
    or (kind = 'organization' and organization_id is not null and profile_id is null)
  )
);

comment on table identity.subdomains is
  'Занятые поддомены *.nodifly.dev (профили и организации в одном пространстве имён)';

alter table identity.subdomains enable row level security;

create policy subdomains_select_own
  on identity.subdomains for select to authenticated
  using (
    profile_id = (select auth.uid())
    or private.is_org_member(organization_id)
  );

grant select on identity.subdomains to authenticated;

-- ------------------------------------------------------------
-- Хелперы
-- ------------------------------------------------------------
create or replace function private.normalize_subdomain(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(
    trim(both '-' from lower(btrim(coalesce(p_name, '')))),
    ''
  )
$$;

-- Годная метка: 3..63 символа, нижний регистр, без дефиса по краям
create or replace function private.is_valid_subdomain(p_name text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_name ~ '^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])?$'
$$;

create or replace function private.subdomain_taken(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_name is null
      or exists (
        select 1 from private.reserved_subdomains r where r.name = p_name
      )
      or exists (
        select 1 from identity.subdomains s where s.name = p_name
      )
$$;

-- Подбирает свободный поддомен из базы (без регистрации)
create or replace function private.suggest_subdomain(p_base text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_base text;
  v_candidate text;
  v_i int := 1;
begin
  v_base := trim(
    both '-' from regexp_replace(lower(btrim(coalesce(p_base, ''))), '[^a-z0-9]+', '-', 'g')
  );
  v_base := trim(both '-' from left(v_base, 56));

  if length(v_base) < 3 then
    v_base := 'user';
  end if;

  v_candidate := v_base;

  while private.subdomain_taken(v_candidate) loop
    v_i := v_i + 1;
    v_candidate := left(v_base, 56) || '-' || v_i::text;

    if v_i > 1000 then
      raise exception 'Не удалось подобрать свободный поддомен для %', p_base
        using errcode = '23505';
    end if;
  end loop;

  return v_candidate;
end;
$$;

-- Регистрирует имя за владельцем (AFTER-триггер: строка владельца уже есть)
create or replace function private.register_subdomain(
  p_kind text,
  p_owner uuid,
  p_name text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_name is null then
    return;
  end if;

  delete from identity.subdomains s
   where (p_kind = 'profile' and s.profile_id = p_owner)
      or (p_kind = 'organization' and s.organization_id = p_owner);

  begin
    insert into identity.subdomains (name, kind, profile_id, organization_id)
    values (
      p_name,
      p_kind,
      case when p_kind = 'profile' then p_owner end,
      case when p_kind = 'organization' then p_owner end
    );
  exception
    when unique_violation then
      raise exception 'Поддомен "%" уже занят', p_name
        using errcode = '23505', constraint = 'subdomains_pkey';
  end;
end;
$$;

-- ------------------------------------------------------------
-- Триггеры на профилях и организациях
-- ------------------------------------------------------------
create or replace function private.assign_subdomain()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_base text;
begin
  -- Значение, которое пришло от клиента (null и '' -> null)
  v_name := case
    when tg_op = 'UPDATE' and to_jsonb(new) ->> 'subdomain' is not distinct from to_jsonb(old) ->> 'subdomain'
      then to_jsonb(new) ->> 'subdomain'
    else private.normalize_subdomain(to_jsonb(new) ->> 'subdomain')
  end;

  -- Пусто -> генерируем из slug/username
  if v_name is null then
    v_base := coalesce(
      to_jsonb(new) ->> 'slug',
      to_jsonb(new) ->> 'username',
      to_jsonb(new) ->> 'name',
      'user'
    );
    new.subdomain := private.suggest_subdomain(v_base);
    return new;
  end if;

  if not private.is_valid_subdomain(v_name) then
    raise exception 'Недопустимый поддомен "%": 3–63 символа a-z, 0-9 и дефис', v_name
      using errcode = '22023';
  end if;

  if exists (
    select 1 from private.reserved_subdomains r where r.name = v_name
  ) then
    raise exception 'Поддомен "%" зарезервирован', v_name
      using errcode = '23505', constraint = 'subdomains_reserved';
  end if;

  new.subdomain := v_name;
  return new;
end;
$$;

create or replace function private.register_subdomain_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.register_subdomain(
    tg_argv[0],
    new.id,
    to_jsonb(new) ->> 'subdomain'
  );
  return null;
end;
$$;

create trigger trg_profiles_00_subdomain
  before insert or update of subdomain on identity.profiles
  for each row execute function private.assign_subdomain('profile');

create trigger trg_profiles_01_subdomain_registry
  after insert or update of subdomain on identity.profiles
  for each row execute function private.register_subdomain_trigger('profile');

create trigger trg_organizations_00_subdomain
  before insert or update of subdomain on identity.organizations
  for each row execute function private.assign_subdomain('organization');

create trigger trg_organizations_01_subdomain_registry
  after insert or update of subdomain on identity.organizations
  for each row execute function private.register_subdomain_trigger('organization');

-- ------------------------------------------------------------
-- Регистрация: поддомен из метаданных signUp (может быть пустым)
-- ------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_base text;
  v_username text;
  v_subdomain text;
  v_requested text;
begin
  v_base := lower(
    regexp_replace(
      split_part(coalesce(new.email, 'user'), '@', 1),
      '[^a-z0-9]+',
      '-',
      'g'
    )
  );
  v_base := trim(both '-' from v_base);

  if length(v_base) < 3 then
    v_base := 'user';
  end if;

  -- Свободное DNS-safe имя поддомена: база, при занятости — числовой суффикс
  v_subdomain := private.suggest_subdomain(v_base);

  -- username уникален; при занятости база + суффикс из id (<= 32)
  v_username := left(v_subdomain, 32);
  if exists (
    select 1 from identity.profiles p where p.username = v_username
  ) then
    v_username := left(v_subdomain, 26) || '_'
      || substr(replace(new.id::text, '-', ''), 1, 5);
  end if;

  v_requested := private.normalize_subdomain(new.raw_user_meta_data ->> 'subdomain');

  insert into identity.profiles (id, username, display_name, subdomain)
  values (
    new.id,
    v_username,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), '')
    ),
    coalesce(v_requested, v_subdomain)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

-- ------------------------------------------------------------
-- Создание организации: необязательный поддомен
-- ------------------------------------------------------------
drop function if exists public.create_organization(text, text);

create or replace function public.create_organization(
  p_name text,
  p_slug text,
  p_subdomain text default null
)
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

  insert into identity.organizations (name, slug, subdomain)
  values (p_name, p_slug, private.normalize_subdomain(p_subdomain))
  returning id into v_id;

  insert into identity.org_members (org_id, user_id, role)
  values (v_id, v_uid, 'owner');

  return v_id;
end;
$$;

revoke execute on function public.create_organization(text, text, text)
  from public, anon;
grant execute on function public.create_organization(text, text, text)
  to authenticated, service_role;

-- ------------------------------------------------------------
-- RPC для приложения
-- ------------------------------------------------------------

-- Проверка свободности (шаг 1 регистрации, доступна до создания аккаунта)
create or replace function public.subdomain_available(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_name text := private.normalize_subdomain(p_name);
begin
  if not private.is_valid_subdomain(v_name) then
    return false;
  end if;

  return not private.subdomain_taken(v_name);
end;
$$;

revoke execute on function public.subdomain_available(text) from public;
grant execute on function public.subdomain_available(text)
  to anon, authenticated, service_role;

-- Смена поддомена своего профиля
create or replace function public.set_subdomain(p_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := private.normalize_subdomain(p_name);
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if v_name is null then
    raise exception 'Укажите имя поддомена' using errcode = '22023';
  end if;

  update identity.profiles set subdomain = v_name where id = v_uid;

  return v_name;
end;
$$;

revoke execute on function public.set_subdomain(text) from public, anon;
grant execute on function public.set_subdomain(text)
  to authenticated, service_role;

-- Смена поддомена организации (owner/admin)
create or replace function public.set_organization_subdomain(
  p_org_id uuid,
  p_name text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := private.normalize_subdomain(p_name);
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not private.has_org_role(p_org_id, array['owner', 'admin']) then
    raise exception 'Недостаточно прав' using errcode = '42501';
  end if;

  if v_name is null then
    raise exception 'Укажите имя поддомена' using errcode = '22023';
  end if;

  update identity.organizations set subdomain = v_name where id = p_org_id;

  return v_name;
end;
$$;

revoke execute on function public.set_organization_subdomain(uuid, text)
  from public, anon;
grant execute on function public.set_organization_subdomain(uuid, text)
  to authenticated, service_role;

-- Разрешение Host -> владелец (роутинг поддоменов в middleware)
create or replace function public.resolve_subdomain(p_name text)
returns table (kind text, profile_id uuid, organization_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select s.kind, s.profile_id, s.organization_id
  from identity.subdomains s
  where s.name = private.normalize_subdomain(p_name)
$$;

revoke execute on function public.resolve_subdomain(text) from public;
grant execute on function public.resolve_subdomain(text)
  to anon, authenticated, service_role;

-- Внутренние хелперы наружу не отдаём
revoke execute on function private.suggest_subdomain(text)
  from public, anon, authenticated;
revoke execute on function private.register_subdomain(text, uuid, text)
  from public, anon, authenticated;
revoke execute on function private.subdomain_taken(text)
  from public, anon, authenticated;
