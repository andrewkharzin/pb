-- ============================================================
-- Ядро идентичности: профили, организации, участники
-- ============================================================

-- Общий триггер обновления updated_at
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Профили (расширение auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique
    check (username ~ '^[a-z0-9_-]{3,32}$'),
  display_name text,
  avatar_url text,
  bio text,
  portfolio_slug text unique
    check (portfolio_slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  portfolio_theme jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Организации (workspaces)
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  plan text not null default 'free'
    check (plan in ('free', 'pro', 'team', 'enterprise')),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Участники организации — источник истины для RLS
create table public.org_members (
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member'
    check (role in ('owner', 'admin', 'member', 'viewer')),
  joined_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create index org_members_user_idx on public.org_members (user_id);

-- Автосоздание профиля при регистрации через Supabase Auth
create or replace function public.handle_new_user()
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

  -- Гарантированная уникальность и длина <= 32
  v_username := left(v_base, 25) || '_' || substr(replace(new.id::text, '-', ''), 1, 6);

  insert into public.profiles (id, username, display_name)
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Владелец организации автоматически становится её участником с ролью owner
create or replace function public.add_org_owner_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.org_members (org_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (org_id, user_id) do update set role = 'owner';

  return new;
end;
$$;

create trigger trg_organizations_add_owner
  after insert on public.organizations
  for each row execute function public.add_org_owner_member();

create trigger trg_profiles_touch
  before update on public.profiles
  for each row execute function public.touch_updated_at();

create trigger trg_organizations_touch
  before update on public.organizations
  for each row execute function public.touch_updated_at();
