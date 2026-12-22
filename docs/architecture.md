# Архитектура базового слоя БД

## Схемы (multi-schema)

| Схема | Назначение | Таблицы |
|---|---|---|
| `identity` | пользователи и tenant-доступ | `profiles`, `organizations`, `org_members`, `subdomains` |
| `workspace` | проекты и доски | `projects`, `boards`, `columns` |
| `graph` | граф задач | `nodes`, `edges` |
| `collab` | обсуждения, документы и пульс | `comments`, `comment_mentions`, `document_revisions`, `artifacts`, `project_members`, `invitations`, `threads`, `messages`, `message_reactions`, `decisions`, `huddles`, `huddle_participants`, `presence`, `handoffs` |
| `ai` | AI и анализ | `ai_runs`, `prompt_templates`, `agent_configs`, `agent_actions`, `analysis_findings`, `dependency_entries` |
| `git` | Git-интеграции | `integrations`, `git_links`, `git_webhook_deliveries` |
| `portfolio` | публичное портфолио | `portfolio_pages`, `portfolio_blocks` |
| `audit` | аудит | `audit_log` |
| `billing` | лимиты и расход | `plan_limits`, `usage_counters` |
| `private` | внутренние хелперы и триггеры | функции |
| `public` | только API-слой | RPC-функции |

Схемы подключены к PostgREST через `supabase/config.toml` (локально) и миграцию `20261216000018_expose_schemas.sql` (managed-проект, настройка `pgrst.db_schemas` у роли `authenticator`); клиенты используют `supabase.schema("graph").from("nodes")`.
`public` намеренно не содержит таблиц: это исключает случайное обращение к таблице по умолчанию и упрощает аудит доступа.

### Tenant-контракт

- `org_id` денормализован во все tenant-таблицы (включая `boards`, `columns`, `nodes`, `edges`, `comments`, `ai_runs`, `integrations`, `git_links` и т.д.).
- `org_id` проставляется BEFORE-триггерами из родителя и защищён составными FK `(parent_id, org_id) -> parent(id, org_id)`.
- Клиент не может подменить `org_id`: триггер пересчитывает его из родителя.
- `portfolio_pages` — личный ресурс профиля; `org_id` появляется только при привязке к проекту и проверяется на членство в организации. `portfolio_blocks` наследуют доступ от страницы.
- `git_webhook_deliveries` может иметь `org_id = null` только для неизвестных доставок без интеграции; такие строки недоступны клиентам.
- `organizations.owner_id` удалён: единственный источник истины — `org_members` с ролью `owner` (нельзя удалить/понизить последнего owner). Создание организации — через RPC `public.create_organization`.

### Поддомены

Пользовательский адрес вида `voronov83.nodifly.dev` выбирается на регистрации (необязательное поле) или генерируется автоматически.

- `identity.subdomains` — единый реестр занятых имён для профилей И организаций (`primary key (name)`): на одном корне домена профиль и организация делят одно пространство имён, а PK закрывает гонки на уровне БД.
- `identity.profiles.subdomain` / `identity.organizations.subdomain` — домен `private.subdomain_label` (RFC 1123 label: `a-z`, `0-9`, дефис, не по краям); `username` остаётся для маршрута `/u/[username]` и имеет свои правила.
- BEFORE-триггер `private.assign_subdomain()` нормализует значение (нижний регистр, trim дефисов) и, если поле пустое, подбирает свободное имя из `username`/`slug` (`demo` → `demo-2`). AFTER-триггер `private.register_subdomain_trigger()` ведёт реестр; занятое или зарезервированное имя даёт `23505` и регистрация отменяется.
- `private.reserved_subdomains` — `www`, `api`, `app`, `admin`, `auth`, `mail`, `supabase` и т.п.
- RPC: `public.subdomain_available(text)` (проверка до создания аккаунта, `anon`/`authenticated`), `public.set_subdomain(text)`, `public.set_organization_subdomain(uuid, text)` (owner/admin), `public.resolve_subdomain(text)` (роутинг `Host → владелец`).
- `private.handle_new_user()` читает поддомен из `raw_user_meta_data ->> 'subdomain'`; при занятости базы `username` добавляется суффикс (`username` ≤ 32, `subdomain` ≤ 63).
- За пределами БД нужны wildcard DNS `*.nodifly.dev` + wildcard TLS, cookie сессии на `.nodifly.dev` и `NEXT_PUBLIC_ROOT_DOMAIN` для разбора хоста в `middleware`.

### Вход через OAuth (Google, GitHub)

- Провайдеры включаются в `supabase/config.toml` (`[auth.external.google]`, `[auth.external.github]`), секреты — переменными `SUPABASE_AUTH_EXTERNAL_*` (локально `supabase/.env.local`); в managed-проекте — Dashboard → Authentication → Providers.
- `private.handle_new_user()` собирает профиль из метаданных провайдера: `username`/поддомен из `user_name` (GitHub) → `preferred_username` → локальной части email, `display_name` из `display_name` → `full_name`/`name`, `avatar_url` из `avatar_url` → `picture`.
- Клиент: `oauthAction` в `lib/auth/actions.ts` редиректит на `/auth/v1/authorize` (Origin из заголовков запроса), обмен кода — в `/auth/callback` через `exchangeCodeForSession`.
- Привязка аккаунтов: если email от провайдера совпадает с существующим, Supabase связывает их (`identity_data.email_verified`), отдельная таблица не нужна.

## Модель данных

### Идентичность и доступ

```
auth.users 1─1 profiles
profiles 1─1 subdomains (kind = profile)
organizations 1─1 subdomains (kind = organization)
organizations 1─N org_members (role = owner задаёт владельца)
org_members N─1 profiles
```

Роль пользователя в организации (`owner`, `admin`, `member`, `viewer`) — основа всех RLS-политик.
`viewer` имеет доступ только на чтение; `owner/admin/member` — на запись. Удаление проектов и организации — только `owner/admin`.

### Проекты и доски

```
organizations 1─N projects 1─N boards 1─N columns
```

- `projects.key` — префикс задач (`BRAIN`), `projects.task_counter` — счётчик номеров.
- На проект максимум одна доска по умолчанию (частичный уникальный индекс).
- `columns.status_key` — ключ статуса (`todo`, `in_progress`, `done`, ...), который подставляется в `nodes.status` при размещении задачи в колонке.

### Граф

```
nodes 1─N edges N─1 nodes
nodes 1─N nodes (parent_id)
```

- `nodes.type` — тип узла (`task`, `bug`, `epic`, `story`, `doc`, `commit`, `pull_request`, `merge_request`, `branch`, `release`, `portfolio_page`, `note`).
- Подзадача — это `task` с заполненным `parent_id`. Отдельного типа `subtask` и связи `subtask_of` нет — один источник истины для иерархии.
- `edges.relation = 'blocks'` — направленная связь «source блокирует target». Обратная `blocked_by` не хранится: блокеры задачи получаются запросом `get_node_blockers`.
- Номера `nodes.number` назначаются триггером только для `task`, `bug`, `epic`, `story`, уникальны в проекте и не переиспользуются.

## Целостность на уровне БД

| Правило | Реализация |
|---|---|
| Задача не может быть без номера | BEFORE INSERT триггер `assign_node_number` + CHECK |
| Родитель и колонка в том же проекте | BEFORE INSERT/UPDATE триггер `validate_node` |
| Нет циклов в `parent_id` | Рекурсивная проверка в `validate_node` |
| Нет циклов в `blocks` | BEFORE INSERT/UPDATE триггер `validate_edge` |
| Ребро только между узлами одного проекта | `validate_edge` |
| Узел нельзя перенести в другой проект | `validate_node` |
| Статус синхронизируется с колонкой | `validate_node` + триггер на смену `columns.status_key` |
| Мягкое удаление не блокирует уникальность | Частичные уникальные индексы |

## RLS

Политики всех tenant-таблиц опираются напрямую на денормализованный `org_id`:

- чтение: `private.is_org_member(org_id)`;
- запись: `private.can_write_org(org_id)` (`owner/admin/member`);
- удаление проектов/организаций: `owner/admin` или `owner` соответственно.

Хелперы лежат в схеме `private` (`security definer`, `search_path = ''`), поэтому политики не рекурсируют в RLS на `org_members`. `auth.jwt()` custom claims намеренно не используются: пользователь может состоять в нескольких организациях, а смена роли должна применяться без перевыпуска токена. `anon` не имеет доступа к таблицам ядра и функциям (кроме публичного портфолио).

Триггеры и внутренние хелперы перенесены в `private`; в `public` остались только явные RPC (`get_node_blockers`, `get_node_subgraph`, `match_nodes`, `agent_can_write`, `integration_secret`, `materialize_repo`, `finding_to_task`, `create_organization`).

## Поиск и RAG

- Полнотекстовый поиск: `nodes.search_tsv` (GIN).
- Поиск по подстроке заголовка: `pg_trgm` GIN-индекс.
- Векторы: `nodes.embedding halfvec(1536)`, HNSW-индекс `halfvec_cosine_ops`.
- Функции: `match_nodes(...)`, `get_node_blockers(uuid)`, `get_node_subgraph(uuid, int)` — `security invoker`, поэтому RLS применяется автоматически.

## Следующие миграции

1. Realtime Broadcast-триггеры на `nodes/edges/columns/comments` + политики `realtime.messages`.
2. pgflow-флоу: определения `generate_portfolio_flow`, `sync_git_flow`, `doc_gen_flow`.
3. Функции-обёртки для типовых операций (перемещение задачи, смена статуса с проверкой блокеров).
4. Storage-политики бакета `project-artifacts`.
5. Партиционирование `audit_log` по месяцам при росте.

---

## Git-интеграции

```
integrations 1─N git_links N─1 nodes
integrations 1─N git_webhook_deliveries
```

- `provider` включает `gitea` наравне с `github/gitlab/bitbucket`.
- Токены и webhook-секреты не хранятся в таблице — только `*_secret_id` из Supabase Vault.
- `git_webhook_deliveries` с `unique(provider, delivery_id)` даёт идемпотентную обработку повторных доставок.
- `validate_git_link` не позволяет привязать интеграцию к узлу чужого проекта.

## AI

```
projects 1─N ai_runs
organizations 1─N prompt_templates
ai_runs 1─N nodes / document_revisions / artifacts / comments (ai_run_id)
```

- `ai_runs.status`: `pending/running/succeeded/failed/cancelled`, `pgflow_run_id` связывает с движком флоу.
- `input_context` хранит подграф-контекст (id узлов/рёбер), `output` — результат.
- Клиенты читают `ai_runs` по RLS проекта, но создавать/менять прогоны может только `service_role`/pgflow.
- `prompt_templates` — библиотека промптов организации с уникальностью имени.

## Документы и артефакты

- `document_revisions` — история версий; `revision` назначается триггером с advisory-lock на узел, `nodes.content` остаётся актуальным контентом.
- `artifacts` — файлы в Storage (`storage_bucket` + `storage_path`), `validate_artifact` сверяет проект узла и артефакта.

## Портфолио

- `portfolio_pages`: `layout` (AST), `rendered_html` (кэш), `status`, `is_public`, `published_at` (авто при публикации).
- `portfolio_blocks`: типизированные блоки, опциональная связь с узлом графа.
- Публичное чтение `anon` разрешено только при `is_public and status = 'published'`; черновики видит только владелец.
- Блоки портфолио могут ссылаться только на узлы проектов, доступных владельцу.

## Комментарии и аудит

- `comments`: AI-комментарии помечаются `generated_by_ai`/`ai_run_id`; упоминания вынесены в `collab.comment_mentions` с FK на профиль (целостность и каскадное удаление).
- Интеграции: `git.integrations` хранит `org_id`, токены — только `*_secret_id` из Supabase Vault.
- `audit_log`: `org_id` обязателен, `project_id`/`actor_id` — опциональны; клиенты только читают, запись через `service_role`/триггеры.

## Карта проекта после импорта репозитория

Импорт репозитория (`lib/repo/analyze.ts` → `lib/project/blueprint.ts`) строит `ProjectMap` и кладёт её в `plan.inspection.map`:

- **Районы** — области проекта (фронтенд, бэкенд, данные, инфраструктура, тесты, документация), **узлы** — модули, сервисы, хранилища, тесты и точки входа, **связи** — `calls/reads/tests/deploys/documents/depends`.
- **Симулятор удара** (`blastRadius`) обратным обходом находит зависимые модули, задетые маршруты и щиты-тесты, считает радиус риска 0–100 и советы.
- **Инсайты** (`analyzeProjectMap`) вычисляют узкие места, хрупкие мосты, горячие точки, щиты и острова без LLM; любой инсайт добавляется в канбан как задача.
- **Экскурсия** проводит по маршрутам и главному выводу; `/map` показывает карту проекта, а без импорта — демо-карту NodiFly (`demoProjectMap`).

Подробности — `docs/design/project-map.md`.

## Пульс проекта

`/pulse` — коммуникационная ткань поверх графа (`collab.project_members`, `invitations`, `threads`, `messages`, `message_reactions`, `decisions`, `huddles`, `huddle_participants`, `presence`, `handoffs`):

- **Нити** привязаны к любой сущности (`anchor_type:anchor_id`: проект, задача, узел карты, инсайт, маршрут, файл, коммит, документ) и открываются deep-link `/pulse?anchor=...`.
- **Резонанс решений**: активное решение на сущности автоматически показывается на связанных сущностях по связям графа с причиной связи.
- **Круги** — временное голосование на сущности; при перевесе «за» круг фиксирует решение и системный протокол.
- **Эстафеты** передают контекст коллеге со статусами `pending/accepted/declined/done`.
- **Роли и права**: `owner/admin/architect/builder/reviewer/observer` + специальные права `invite/manage_roles/resolve_decisions/call_huddle/handoff/moderate`; приглашения по токену `/pulse?invite=...`.
- RLS использует `private.pulse_role`, `private.pulse_can`, `private.pulse_can_write`, `private.pulse_can_read`; RPC приглашений — `create_project_invite`, `project_invite_by_token`, `accept_project_invite`.

Подробности — `docs/design/project-pulse.md`.

## Проектирование потоков

Сценарии интеграций, AI-диспетчера, Portfolio Forge и Realtime Broadcast описаны в `docs/flows.md` (пока без SQL-реализации Realtime/pgflow).
