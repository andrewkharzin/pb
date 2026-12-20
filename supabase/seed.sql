-- ============================================================
-- Демо-данные для локальной разработки (supabase db reset)
-- ============================================================

-- Демо-пользователь: demo@nodifly.dev / nodifly
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
)
values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-4111-8111-111111111111',
  'authenticated',
  'authenticated',
  'demo@nodifly.dev',
  extensions.crypt('nodifly', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"display_name":"Demo User"}'::jsonb,
  now(),
  now(),
  '',
  '',
  '',
  ''
)
on conflict (id) do nothing;

insert into auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
)
values (
  '11111111-1111-4111-8111-111111111112',
  '11111111-1111-4111-8111-111111111111',
  '{"sub":"11111111-1111-4111-8111-111111111111","email":"demo@nodifly.dev","email_verified":true}'::jsonb,
  'email',
  '11111111-1111-4111-8111-111111111111',
  now(),
  now(),
  now()
)
on conflict do nothing;

-- Профиль создаётся триггером handle_new_user; уточняем username/поля
update identity.profiles
set
  username = 'demo',
  display_name = 'Demo User',
  bio = 'Локальный демо-пользователь NodiFly',
  portfolio_slug = 'demo',
  subdomain = 'demo'
where id = '11111111-1111-4111-8111-111111111111';

-- Организация и владелец (org_members — единственный источник истины)
insert into identity.organizations (id, name, slug, plan)
values (
  '22222222-2222-4222-8222-222222222222',
  'NodiFly Demo',
  'nodifly-demo',
  'pro'
);

insert into identity.org_members (org_id, user_id, role)
values (
  '22222222-2222-4222-8222-222222222222',
  '11111111-1111-4111-8111-111111111111',
  'owner'
);

-- Проект
insert into workspace.projects (id, org_id, name, key, description, created_by)
values (
  '33333333-3333-4333-8333-333333333333',
  '22222222-2222-4222-8222-222222222222',
  'NodiFly',
  'NF',
  'Демо-проект: граф задач, документов и кода',
  '11111111-1111-4111-8111-111111111111'
);

-- Доска
insert into workspace.boards (id, project_id, name, view_type, is_default)
values (
  '44444444-4444-4444-8444-444444444444',
  '33333333-3333-4333-8333-333333333333',
  'Главная доска',
  'kanban',
  true
);

-- Колонки
insert into workspace.columns (id, board_id, name, status_key, position, wip_limit)
values
  ('55555555-5555-4555-8555-555555555501', '44444444-4444-4444-8444-444444444444', 'Бэклог', 'backlog', 1000, null),
  ('55555555-5555-4555-8555-555555555502', '44444444-4444-4444-8444-444444444444', 'К выполнению', 'todo', 2000, null),
  ('55555555-5555-4555-8555-555555555503', '44444444-4444-4444-8444-444444444444', 'В работе', 'in_progress', 3000, 3),
  ('55555555-5555-4555-8555-555555555504', '44444444-4444-4444-8444-444444444444', 'Ревью', 'review', 4000, 5),
  ('55555555-5555-4555-8555-555555555505', '44444444-4444-4444-8444-444444444444', 'Готово', 'done', 5000, null);

-- Узлы графа: номера NF-1..NF-6 назначаются триггером assign_node_number.
-- Вставляем по одному, чтобы дочерние узлы видели родителя в validate_node.
insert into graph.nodes (
  id, project_id, type, parent_id, title, content, column_id, position, priority, created_by
)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
  '33333333-3333-4333-8333-333333333333',
  'epic',
  null,
  'MVP: базовая структура',
  'Эпик первого этапа NodiFly.',
  '55555555-5555-4555-8555-555555555503',
  1000,
  3,
  '11111111-1111-4111-8111-111111111111'
);

insert into graph.nodes (
  id, project_id, type, parent_id, title, content, column_id, position, priority, created_by
)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
  '33333333-3333-4333-8333-333333333333',
  'task',
  null,
  'Спроектировать схему БД и миграции',
  'Ядро графа, RLS-политики, триггеры целостности.',
  '55555555-5555-4555-8555-555555555505',
  1000,
  4,
  '11111111-1111-4111-8111-111111111111'
);

insert into graph.nodes (
  id, project_id, type, parent_id, title, content, column_id, position, priority, created_by
)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03',
  '33333333-3333-4333-8333-333333333333',
  'task',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
  'Реализовать RLS-политики',
  'Хелперы в private, политики на все таблицы ядра.',
  '55555555-5555-4555-8555-555555555505',
  2000,
  3,
  '11111111-1111-4111-8111-111111111111'
);

insert into graph.nodes (
  id, project_id, type, parent_id, title, content, column_id, position, priority, created_by
)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04',
  '33333333-3333-4333-8333-333333333333',
  'task',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
  'Настроить seed и локальный запуск',
  'Демо-организация, проект, доска и задачи.',
  '55555555-5555-4555-8555-555555555505',
  3000,
  3,
  '11111111-1111-4111-8111-111111111111'
);

insert into graph.nodes (
  id, project_id, type, parent_id, title, content, column_id, position, priority, created_by
)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05',
  '33333333-3333-4333-8333-333333333333',
  'task',
  null,
  'Подключить Realtime Broadcast',
  'Синхронизация канбана через каналы project:<id>.',
  '55555555-5555-4555-8555-555555555503',
  1000,
  3,
  '11111111-1111-4111-8111-111111111111'
);

insert into graph.nodes (
  id, project_id, type, parent_id, title, content, column_id, position, priority, created_by
)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06',
  '33333333-3333-4333-8333-333333333333',
  'task',
  null,
  'Настроить AI-диспетчер',
  'Проверка инвариантов и запуск pgflow-флоу.',
  '55555555-5555-4555-8555-555555555502',
  1000,
  4,
  '11111111-1111-4111-8111-111111111111'
);

insert into graph.nodes (
  id, project_id, type, parent_id, title, content, column_id, position, priority, created_by
)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07',
  '33333333-3333-4333-8333-333333333333',
  'doc',
  null,
  'Архитектура NodiFly',
  '# NodiFly\n\nГраф задач, документов и кода поверх Supabase.',
  null,
  null,
  0,
  '11111111-1111-4111-8111-111111111111'
);

-- Связи графа
insert into graph.edges (source_id, target_id, relation)
values
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa06',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05',
    'blocks'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa05',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07',
    'references'
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa07',
    'documented_in'
  );
