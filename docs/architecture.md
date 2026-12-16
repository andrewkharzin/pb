# Архитектура базового слоя БД

## Модель данных

### Идентичность и доступ

```
auth.users 1─1 profiles
profiles 1─N organizations (owner_id)
organizations 1─N org_members N─1 profiles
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

Хелперы лежат в схеме `private` (`security definer`, `search_path = ''`), поэтому:

- политики не вызывают рекурсию RLS на `org_members` / `projects`;
- функции не торчат как RPC в схеме `public`;
- `anon` не имеет доступа к таблицам ядра и функциям.

Основные хелперы: `private.is_org_member`, `private.has_org_role`, `private.has_project_access`, `private.can_write_project`, `private.has_board_access`, `private.can_write_board`, `private.node_project_id`.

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

- `comments`: `mentions uuid[]` + GIN-индекс, AI-комментарии помечаются `generated_by_ai`/`ai_run_id`.
- `audit_log`: `org_id` обязателен, `project_id`/`actor_id` — опциональны; клиенты только читают, запись через `service_role`/триггеры.

## Проектирование потоков

Сценарии интеграций, AI-диспетчера, Portfolio Forge и Realtime Broadcast описаны в `docs/flows.md` (пока без SQL-реализации Realtime/pgflow).
