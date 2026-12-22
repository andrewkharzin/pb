git # Проектирование потоков (без применения к Supabase)

Документ фиксирует, как будущие Edge Functions и pgflow-флоу будут работать с уже спроектированной схемой БД.

## 1. Git webhook -> граф задач

**Вход:** `POST /functions/v1/git-webhook` от GitHub/GitLab/Gitea/Bitbucket.

1. Проверить подпись вебхука (секрет из Vault по `integrations.webhook_secret_id`).
2. Вставить доставку в `git_webhook_deliveries` (`provider`, `delivery_id`, `event_type`, `payload`). При конфликте `(provider, delivery_id)` — вернуть 200 и не обрабатывать повторно.
3. Найти `integrations` по провайдеру и репозиторию (`repo_owner`, `repo_name`).
4. Для push/PR/MR:
   - извлечь ключи задач из сообщения/названия ветки: `\b([A-Z][A-Z0-9]{1,9})-(\d+)\b`;
   - найти `projects` по `key` в организации интеграции;
   - найти `nodes` по `(project_id, number)`;
   - создать/обновить `git_links` к узлу задачи (`commit`, `pull_request`, `merge_request`, `branch`).
5. Отметить `git_webhook_deliveries.status = 'processed'`, записать `error` при сбое.

**Обратное направление (Brain -> Git):**
действие пользователя «создать ветку» -> Edge Function вызывает API провайдера, создаёт ветку `feature/<KEY>-<number>` и пишет `git_links` с типом `branch`.

## 2. AI-диспетчер и инварианты

Событие: задача перемещена в колонку/статус.

1. Проверить инвариант: если целевой статус `done`, убедиться, что у задачи нет открытых блокеров (`get_node_blockers` + фильтр по статусу, отличному от `done`).
2. Если инвариант нарушен — вернуть ошибку, не менять `column_id/status`.
3. Собрать контекст RAG: `get_node_subgraph(node_id, 2)` + `document_revisions` + `git_links` + `artifacts`.
4. Создать `ai_runs` (`kind = 'generate_changelog' | 'generate_docs' | ...`, `input_context` = id подграфа) со статусом `pending`.
5. Запустить pgflow-флоу; в `ai_runs.pgflow_run_id` сохранить id запуска.
6. По завершении записать `output`, `tokens_*`, `cost_usd`, `status`, `finished_at`; создать артефакты/ревизии с `ai_run_id`.

**Почему pgflow:** многошаговые LLM-вызовы и ретраи не должны жить в короткоживущей Edge Function; pgflow работает на `pgmq + pg_cron` поверх того же PostgreSQL.

## 3. Portfolio Forge (генерация страницы портфолио)

Запуск: пользователь нажимает «Собрать портфолио» на проекте.

**pgflow DAG (черновик):**

1. `collect_projects` — найти проекты и завершённые задачи (`status='done'`), у которых есть `git_links` или `artifacts`.
2. `collect_evidence` — подтянуть коммиты/скриншоты/метаданные задач.
3. `draft_story` — AI-агент «Планировщик»: структура «Проблема -> Решение -> Стек -> Результат».
4. `design_layout` — AI-агент «Дизайнер»: сгенерировать JSON-макет блоков.
5. `render_page` — «Верстальщик»: собрать `rendered_html`.
6. `persist` — записать `portfolio_pages` (`layout`, `rendered_html`, `status='draft'`) и `portfolio_blocks`; связать с `ai_runs`.

Публикация: пользователь выставляет `status='published'`, `is_public=true` — триггер проставит `published_at`; страница становится доступна `anon` по RLS.

## 4. Realtime Broadcast (дизайн, пока без миграции)

- Канал: `project:<project_id>`.
- Источник событий: триггеры на `nodes`, `edges`, `columns`, `boards`, `comments`.
- Триггер вызывает `realtime.broadcast_changes(...)` (Supabase Broadcast) вместо `postgres_changes` — лучше масштабируется и не требует публикации таблиц.
- Клиент подписывается на канал после проверки доступа через RLS.
- Политики на `realtime.messages` должны разрешать чтение/запись только участникам организации проекта (через `private.is_org_member` / `has_project_access`).
- TODO: SQL-миграция с триггерами и политиками `realtime.messages` — отдельный этап.

### Пульс как транспорт

Коммуникационный слой «Пульс» (`docs/design/project-pulse.md`) уже реализован таблицами `collab.*`: нити на любой сущности, решения с резонансом, круги, эстафеты и присутствие. Realtime Broadcast для него использует тот же канал `project:<project_id>`: триггеры на `collab.messages`, `collab.decisions`, `collab.huddles`, `collab.presence` и `collab.handoffs` публикуют изменения после проверки RLS-доступа.

## 5. Безопасность и секреты

- Edge Functions работают от `service_role` только для служебных операций (запись `ai_runs`, вебхуков, генераций).
- Пользовательские действия идут через `authenticated` + RLS.
- Токены провайдеров и webhook-секреты — только в Supabase Vault; в БД хранятся `uuid`-ссылки.
- Публичный доступ `anon` ограничен чтением опубликованных `portfolio_pages` и их `portfolio_blocks`.
