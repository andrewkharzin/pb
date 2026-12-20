-- ============================================================
-- OAuth-провайдеры (Google, GitHub): метаданные нового пользователя
--
-- Google отдаёт full_name / name / picture, GitHub — user_name / avatar_url.
-- Раньше handle_new_user брал только display_name и email, поэтому OAuth-аккаунты
-- получали display_name из email и поддомен вида "user-1a2b3c" вместо ника.
-- ============================================================

-- Единая нормализация базы поддомена из произвольной строки
create or replace function private.subdomain_base(p_raw text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when btrim(coalesce(p_raw, '')) = '' then null
    else left(
      trim(both '-' from regexp_replace(lower(btrim(p_raw)), '[^a-z0-9]+', '-', 'g')),
      56
    )
  end
$$;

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
  v_base := coalesce(private.subdomain_base(p_base), 'user');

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

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_email_local text := split_part(coalesce(new.email, ''), '@', 1);
  v_base text;
  v_username text;
  v_subdomain text;
  v_requested text;
  v_display text;
  v_avatar text;
begin
  -- База имени: ник провайдера (GitHub user_name) -> email
  v_base := coalesce(
    private.subdomain_base(v_meta ->> 'user_name'),
    private.subdomain_base(v_meta ->> 'preferred_username'),
    private.subdomain_base(v_email_local),
    'user'
  );

  if length(v_base) < 3 then
    v_base := 'user';
  end if;

  v_subdomain := private.suggest_subdomain(v_base);
  v_requested := private.normalize_subdomain(v_meta ->> 'subdomain');

  -- username уникален; при занятости база + суффикс из id (<= 32)
  v_username := left(v_subdomain, 32);
  if exists (
    select 1 from identity.profiles p where p.username = v_username
  ) then
    v_username := left(v_subdomain, 26) || '_'
      || substr(replace(new.id::text, '-', ''), 1, 5);
  end if;

  -- Имя: display_name -> Google full_name/name -> email
  v_display := coalesce(
    nullif(v_meta ->> 'display_name', ''),
    nullif(v_meta ->> 'full_name', ''),
    nullif(v_meta ->> 'name', ''),
    nullif(v_email_local, '')
  );

  -- Аватар: Google picture / GitHub avatar_url
  v_avatar := coalesce(
    nullif(v_meta ->> 'avatar_url', ''),
    nullif(v_meta ->> 'picture', '')
  );

  insert into identity.profiles (id, username, display_name, avatar_url, subdomain)
  values (
    new.id,
    v_username,
    v_display,
    v_avatar,
    coalesce(v_requested, v_subdomain)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;
