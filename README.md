# NodiFly

Спроектированный слой данных и веб-приложение проекта «NodiFly»:
граф задач, документов и кода, AI-диспетчер и генерация портфолио.

- `supabase/` — схема БД и миграции (Supabase / PostgreSQL);
- `apps/web/` — Next.js 15 + React 19 + Tailwind CSS: auth, интерактивные экраны канбана, графа, AI-диспетчера, Portfolio Forge и Git-интеграций;
- `docs/` — архитектура и проектирование потоков.

Экраны работают на demo-фикстурах из `src/lib/demo/data.ts`; подключение к реальным таблицам, Edge Functions, pgflow-флоу и Realtime-триггеры — следующие этапы (см. `docs/flows.md`).

## Структура

```
nodifly/
├── README.md
├── package.json
├── .gitignore
├── apps/
│   └── web/                    # Next.js 15 (App Router)
│       ├── src/app/            # /, /why, /login, /register, (app)/
│       ├── src/components/     # auth, board, graph, brain, portfolio, workspace, ui
│       ├── src/lib/demo/       # demo-фикстуры для интерактивных экранов
│       ├── src/lib/supabase/
│       └── .env.example
├── docs/
│   ├── architecture.md
│   ├── flows.md
│   ├── mcp.md
│   ├── integration/            # продакшн-подключение Git, AI и OAuth
│   │   ├── git-import.md
│   │   ├── ai-agents.md
│   │   └── auth-oauth.md
│   └── design/                 # дизайн-план, карта проекта и visual refresh
│       ├── project-map.md
│       └── project-pulse.md
└── supabase/
    ├── config.toml
    ├── .env.example           # серверные секреты Edge Functions и OAuth (supabase/.env.local)
    ├── seed.sql
    ├── functions/
    │   ├── _shared/            # providers (Git), llm (OpenAI-compat), entities, supabase
    │   ├── mcp/                # MCP-сервер (Edge Function, только чтение)
    │   ├── git-webhook/        # приём вебхуков GitHub/GitLab/Gitea/Bitbucket
    │   ├── git-import/         # импорт репозитория в сущности NodiFly
    │   ├── ai-dispatch/        # прогон диспетчера → agent_actions(proposed)
    │   └── embed-nodes/        # эмбеддинги узлов для RAG
    └── migrations/
        ├── 20261216000001_extensions.sql
        ├── 20261216000002_core_identity.sql
        ├── 20261216000003_projects_boards.sql
        ├── 20261216000004_graph.sql
        ├── 20261216000005_rls.sql
        ├── 20261216000006_queries.sql
        ├── 20261216000007_git_integrations.sql
        ├── 20261216000008_ai.sql
        ├── 20261216000009_documents_artifacts.sql
        ├── 20261216000010_portfolio.sql
        ├── 20261216000011_comments_audit.sql
        ├── 20261216000012_security_hardening.sql
        └── 20261216000013_agents.sql   # agent_configs, agent_actions, materialize_repo
```

Продакшн-инструкции: **импорт репозиториев** — `docs/integration/git-import.md`,
**подключение моделей для агентов и диспетчеров** — `docs/integration/ai-agents.md`.

## Быстрый старт

Нужны Node.js 20+ и Docker (для локального Supabase).

```bash
npm run db:start   # поднять локальный Supabase
npm run db:reset   # применить миграции и seed.sql
npm run web:dev    # запустить Next.js на http://localhost:3000
npm run db:stop    # остановить Supabase
```

Перед запуском web-приложения скопируйте `apps/web/.env.example` в
`apps/web/.env.local` и заполните ключи из `npm run db:status`.

После `db:reset` доступен демо-пользователь:

- email: `demo@nodifly.dev`
- password: `nodifly`

## Web-приложение

`apps/web` — Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4.
Supabase-клиенты для браузера/сервера, middleware сессии, server actions
входа/регистрации с Zod и командная палитра `⌘K`.

### Публичные страницы

- `/` — лендинг с переходами в демо-разделы;
- `/why` — манифест и сравнение с обычными трекерами (Jira / Linear / Notion);
- `/login`, `/register` — вход и регистрация с анимациями и проверкой пароля;
- `/auth/callback` — обмен кода/OTP на сессию.

### Рабочее пространство

- `/dashboard` — пульт проекта: Project Pulse, AI Radar, критическая цепочка, лента контекста и последние AI-прогоны;
- `/board` — канбан с drag & drop, поиском, фильтром по исполнителю/блокерам и **AI-guardrail**: задачу с открытым блокером нельзя перевести в «Готово»;
- `/pulse` — коммуникационная ткань проекта: нити на любой сущности, резонанс решений по графу, круги с голосованием, эстафеты контекста, живой фокус, роли/права и приглашения по ссылке;
- `/graph` — интерактивный SVG-граф: фильтры связей, поиск, фокус на узле, инспектор, переходы по связям и копирование капсулы;
- `/brain` — AI-диспетчер: конструктор контекстной капсулы (глубина, модель, источники), имитация AI-разбора с доказательствами и журнал прогонов;
- `/portfolio` — Portfolio Forge: готовность из доказательств, 3 темы, DAG-генерация, публикация и живой предпросмотр;
- `/integrations` — Gitea/GitHub/GitLab: sync/pause/connect, Autolink playground с распознаванием `NF-123`, лента вебхуков и Vault-секреты.

### Demo-режим

Если `NEXT_PUBLIC_SUPABASE_*` не заданы, приложение открывает рабочее
пространство в demo-режиме на фикстурах — удобно для просмотра экранов без
Docker и Supabase. Если env заданы, работает обычная проверка сессии через
Supabase Auth.

```bash
npm run web:dev
npm run web:build
npm run web:lint
```

## Что вошло в базовый слой

- **Расширения:** `pgcrypto` (генерация паролей/хэшей), `pg_trgm` (поиск по title), `vector` (halfvec 1536 + HNSW для будущего RAG).
- **Идентичность:** `profiles`, `organizations`, `org_members`.
- **Проекты:** `projects`, `boards`, `columns`.
- **Граф:** `nodes` и `edges` — единые узлы для задач/доков/коммитов и типизированные связи.
- **Целостность:** автонумерация задач (`NF-123`), запрет циклов в `blocks` и `parent_id`, проверка принадлежности родителя/колонки/концов рёбер одному проекту.
- **RLS:** включён на всех таблицах, доступ через членство в организации и роли (`owner/admin/member/viewer`).
- **Git-интеграции:** `integrations` (github/gitlab/gitea/bitbucket, секреты через Vault), `git_links`, `git_webhook_deliveries` для идемпотентности вебхуков.
- **AI:** `ai_runs` (аудит прогонов, связь с pgflow), `prompt_templates`, FK `nodes.ai_run_id`.
- **Документы и файлы:** `document_revisions` с автонумерацией ревизий, `artifacts` (docx/pdf/image/export/portfolio_bundle).
- **Портфолио:** `portfolio_pages`, `portfolio_blocks`, публичная RLS-политика для `anon` только для опубликованных страниц.
- **Коммуникации:** `comments` (упоминания через `uuid[]` + GIN), `audit_log` (append-only для клиентов), «Пульс проекта» в `collab.*` (участники, приглашения, нити, сообщения, реакции, решения, круги, присутствие, эстафеты).
- **Seed:** демо-организация, проект, доска с колонками, задачи, подзадачи, документ и связи графа.

## Ключевые решения (отличия от черновика из `intro.txt`)

1. **Единый источник иерархии задач** — `nodes.parent_id`. Тип `subtask` и связь `subtask_of` убраны, чтобы не было трёх способов задать одно и то же.
2. **Человекочитаемый номер задачи** — `nodes.number` + счётчик `projects.task_counter`, уникальный в рамках проекта. Нужен для Git-интеграции (`NF-123`).
3. **Мягкое удаление не конфликтует с уникальностью** — частичные уникальные индексы `where deleted_at is null`.
4. **RLS-хелперы вынесены в схему `private`** с `security definer` и фиксированным `search_path` — нет рекурсии политик и лишних RPC в `public`.
5. **Проверка инвариантов графа на уровне БД** — триггеры, а не только приложение.
6. **Статус узла синхронизируется с колонкой** — при установке `column_id` берётся `columns.status_key`.

## Что ещё не реализовано

- Broadcast-триггеры Realtime и политики `realtime.messages`;
- pgflow-флоу и Edge Functions (`git-webhook`, `ai-dispatcher`, `portfolio-forge`); MCP-сервер (`functions/mcp`) — исключение, уже задеплоен и работает (см. `docs/mcp.md`);
- подключение экранов к реальным таблицам Supabase вместо demo-фикстур (сейчас интерактив и guardrails имитируются на клиенте);
- редакторы документов и полноценные CRUD-экраны проектов/досок;
- наполнение seed для новых таблиц (интеграции, портфолио, комментарии).

## Состояние удалённой БД

Миграции применены к проекту Supabase **`pbrain`** (ref `ayrrupsvzkuzzrrnyhuh`,
регион `eu-west-1`, PostgreSQL 17) через Supabase MCP `apply_migration`:

- 12 версий миграций в `supabase_migrations.schema_migrations`, истории выровнены по локальным версиям `20261216000001…20261216000012` (можно продолжать `supabase db push`);
- 19 таблиц в схеме `public`, RLS включён на всех;
- 68 RLS-политик; схемы `private` (хелперы) и `extensions` (`pgcrypto`, `pg_trgm`, `vector`);
- триггеры проверены функциональным smoke-тестом: автонумерация задач, синхронизация статуса из колонки, рекурсивные блокеры, запрет циклов в `blocks`;
- `20261216000012_security_hardening.sql` закрывает замечания advisors: `EXECUTE` на триггерных `SECURITY DEFINER` функциях отозван (0 security-lints).
