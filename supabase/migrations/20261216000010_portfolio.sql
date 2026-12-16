-- ============================================================
-- Портфолио: страницы и блоки, публичный просмотр
-- ============================================================

create table public.portfolio_pages (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  title text not null check (length(btrim(title)) between 1 and 160),
  -- AST/layout от AI-агента-дизайнера
  layout jsonb not null default '{}'::jsonb,
  -- Кэш отрендеренной страницы
  rendered_html text,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  is_public boolean not null default false,
  ai_run_id uuid references public.ai_runs(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, slug)
);

create index portfolio_pages_project_idx
  on public.portfolio_pages (project_id)
  where project_id is not null;

create index portfolio_pages_public_idx
  on public.portfolio_pages (is_public, status)
  where is_public and status = 'published';

create table public.portfolio_blocks (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.portfolio_pages(id) on delete cascade,
  node_id uuid references public.nodes(id) on delete set null,
  block_type text not null check (block_type in (
    'hero', 'project_card', 'timeline', 'skills',
    'stats', 'gallery', 'text', 'code_snippet'
  )),
  position int not null check (position >= 0),
  props jsonb not null default '{}'::jsonb
    check (jsonb_typeof(props) = 'object'),
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index portfolio_blocks_page_position_idx
  on public.portfolio_blocks (page_id, position);

create index portfolio_blocks_node_idx
  on public.portfolio_blocks (node_id)
  where node_id is not null;

-- ------------------------------------------------------------
-- Триггеры страницы
-- ------------------------------------------------------------
create or replace function public.handle_portfolio_publish()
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

create trigger trg_portfolio_pages_01_publish
  before insert or update on public.portfolio_pages
  for each row execute function public.handle_portfolio_publish();

create trigger trg_portfolio_pages_02_touch
  before update on public.portfolio_pages
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------------
-- Хелперы публичного доступа
-- ------------------------------------------------------------
create or replace function private.portfolio_page_public(p_page_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.portfolio_pages p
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
    from public.portfolio_pages p
    where p.id = p_page_id
      and p.profile_id = (select auth.uid())
  );
$$;

revoke execute on function private.portfolio_page_public(uuid) from public;
revoke execute on function private.is_portfolio_owner(uuid) from public;

-- anon нужен доступ к публичной проверке страницы
grant usage on schema private to anon;
grant execute on function private.portfolio_page_public(uuid)
  to anon, authenticated, service_role;
grant execute on function private.is_portfolio_owner(uuid)
  to authenticated, service_role;

-- ------------------------------------------------------------
-- RLS
-- ------------------------------------------------------------
alter table public.portfolio_pages enable row level security;
alter table public.portfolio_blocks enable row level security;

create policy portfolio_pages_public_read
  on public.portfolio_pages for select
  to anon, authenticated
  using (is_public and status = 'published');

create policy portfolio_pages_owner_read
  on public.portfolio_pages for select
  to authenticated
  using (profile_id = (select auth.uid()));

create policy portfolio_pages_owner_insert
  on public.portfolio_pages for insert
  to authenticated
  with check (profile_id = (select auth.uid()));

create policy portfolio_pages_owner_update
  on public.portfolio_pages for update
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

create policy portfolio_pages_owner_delete
  on public.portfolio_pages for delete
  to authenticated
  using (profile_id = (select auth.uid()));

create policy portfolio_blocks_public_read
  on public.portfolio_blocks for select
  to anon, authenticated
  using (private.portfolio_page_public(page_id));

create policy portfolio_blocks_owner_read
  on public.portfolio_blocks for select
  to authenticated
  using (private.is_portfolio_owner(page_id));

create policy portfolio_blocks_owner_insert
  on public.portfolio_blocks for insert
  to authenticated
  with check (
    private.is_portfolio_owner(page_id)
    and (
      node_id is null
      or private.has_project_access(private.node_project_id(node_id))
    )
  );

create policy portfolio_blocks_owner_update
  on public.portfolio_blocks for update
  to authenticated
  using (private.is_portfolio_owner(page_id))
  with check (
    private.is_portfolio_owner(page_id)
    and (
      node_id is null
      or private.has_project_access(private.node_project_id(node_id))
    )
  );

create policy portfolio_blocks_owner_delete
  on public.portfolio_blocks for delete
  to authenticated
  using (private.is_portfolio_owner(page_id));

-- ------------------------------------------------------------
-- Гранты
-- ------------------------------------------------------------
grant usage on schema public to anon;

grant select on public.portfolio_pages, public.portfolio_blocks to anon;
grant select, insert, update, delete
  on public.portfolio_pages, public.portfolio_blocks to authenticated;

grant all on public.portfolio_pages to service_role;
grant all on public.portfolio_blocks to service_role;
