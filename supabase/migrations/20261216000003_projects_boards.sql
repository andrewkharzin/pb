-- ============================================================
-- Проекты, доски, колонки
-- ============================================================

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 160),
  -- Префикс задач: BRAIN-123
  key text not null check (key ~ '^[A-Z][A-Z0-9]{1,9}$'),
  description text,
  is_portfolio_public boolean not null default false,
  settings jsonb not null default '{}'::jsonb,
  -- Счётчик номеров задач проекта (инкрементируется триггером в nodes)
  task_counter bigint not null default 0 check (task_counter >= 0),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Мягко удалённые проекты не мешают повторно использовать key
create unique index projects_org_key_unique_idx
  on public.projects (org_id, key)
  where deleted_at is null;

create index projects_org_idx on public.projects (org_id) where deleted_at is null;

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  view_type text not null default 'kanban'
    check (view_type in ('kanban', 'graph', 'timeline', 'table', 'calendar')),
  config jsonb not null default '{}'::jsonb,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index boards_project_idx on public.boards (project_id);
-- На проект — не больше одной доски по умолчанию
create unique index boards_one_default_per_project_idx
  on public.boards (project_id)
  where is_default;

create table public.columns (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  status_key text not null
    check (status_key ~ '^[a-z][a-z0-9_]{1,31}$'),
  position numeric not null default 0,
  wip_limit int check (wip_limit is null or wip_limit > 0),
  automation_rules jsonb not null default '[]'::jsonb
    check (jsonb_typeof(automation_rules) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index columns_board_position_idx on public.columns (board_id, position);

create trigger trg_projects_touch
  before update on public.projects
  for each row execute function public.touch_updated_at();

create trigger trg_boards_touch
  before update on public.boards
  for each row execute function public.touch_updated_at();

create trigger trg_columns_touch
  before update on public.columns
  for each row execute function public.touch_updated_at();
