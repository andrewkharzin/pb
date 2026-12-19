# План: продакшн-подключение импорта и AI (агенты/диспетчеры)

Статус: **реализовано 2026-12-19** (сборка — GPT Astra, проверка — DeepSeek).
Автор плана: DeepSeek. Исполнитель: GPT Astra.

Не проверено в среде (нет Docker/Postgres/сети к провайдерам): применение
миграции `13_agents` и живые вызовы Git/LLM. Deno-модули прошли реальный
`deno check` (2.9.9); веб (`tsc`/`lint`/`build`) — зелёный.

## 0. Что установлено при разведке (baseline)

- **Импорт из Git — демо.** `apps/web/src/lib/repo/analyze.ts` парсит URL
  эвристиками на клиенте; `lib/onboarding/plan.ts` детерминированно собирает
  `GeneratedPlan` (стадии/задачи/рёбра/диспетчеры). Ни одного запроса к
  GitHub/GitLab API в репозитории нет.
- **AI — демо.** `apps/web/src/lib/agents/model.ts` — фикстуры агентов,
  хеш-генерация действий. Ни одного вызова LLM в репозитории нет.
- **Схема готова как скелет.** Есть `integrations`, `git_links`,
  `git_webhook_deliveries` (идемпотентность), `ai_runs`, `prompt_templates`,
  `nodes.embedding halfvec(1536)` + HNSW, `match_nodes`, `get_node_blockers`,
  `get_node_subgraph`, `private.has_project_access/can_write_project`.
- **Нет рантайма pgflow/pgmq** в миграциях; `ai_runs.pgflow_run_id` — просто
  uuid-ссылка. Значит: очередь/оркестрация — отдельный слой (описан, не
  обязателен в этом этапе).
- Локальный Supabase/Edge Functions в среде не поднимаются — Deno-функции
  проверяются статически, приложение продолжает работать в demo-режиме.

## 1. Решения

- **Провайдер моделей:** OpenAI-compatible (`base_url` + key): OpenAI, Azure,
  OpenRouter, Groq, vLLM/self-host, DeepSeek. Совпадает с `halfvec(1536)`.
- **Git-провайдеры:** GitHub / GitLab / Gitea / Bitbucket через единый адаптер.
- **Секреты — только в Vault.** В БД только `*_secret_id`. Никаких токенов в коде.
- **AI ничего не пишет в граф без одобрения.** Диспетчер создаёт
  `agent_actions` в состоянии `proposed`; применение — только после approve
  (`applied`) и через серверную функцию с проверкой инвариантов.
- **Инвариант «done»** проверяется в БД (`get_node_blockers`), а не в LLM.

## 2. Артефакты

### Документация (продакшн-гайды)
| Файл | Содержание |
|---|---|
| `docs/integration/git-import.md` | Подключение GitHub/GitLab/Gitea/Bitbucket: выбор способа auth (GitHub App / OAuth / PAT), создание `integrations`, регистрация webhook, проверка подписи, идемпотентность `git_webhook_deliveries`, autolink `KEY-\d+`, трансформация «репозиторий → сущности NodiFly» (project/board/columns/nodes/edges), лимиты API и rate-limit, чек-лист. |
| `docs/integration/ai-agents.md` | Провайдер OpenAI-compatible: переменные окружения, `ai_runs` lifecycle, промпты и `prompt_templates`, structured output (JSON schema), RAG по `match_nodes`, эмбеддинги в `nodes.embedding`, каталог диспетчеров, guardrails и approval-flow, учёт токенов/стоимости, observability, безопасность и Vault, чек-лист. |

### Миграция
| Файл | Содержание |
|---|---|
| `supabase/migrations/20261216000013_agents.sql` | `agent_configs` (проектные конфиги диспетчеров/агентов), `agent_actions` (журнал предложений и одобрений), RLS по образцу существующих политик, гранты. |

### Edge Functions (Deno, Supabase)
| Файл | Назначение |
|---|---|
| `supabase/functions/_shared/providers.ts` | `GitAdapter` интерфейс + реализации для 4 провайдеров: `getSnapshot`, `verifyWebhook`, `parseWebhook`. |
| `supabase/functions/_shared/llm.ts` | OpenAI-compatible: `chat()` (опц. JSON/schema), `embed()`, `llmFromEnv()`, учёт usage. |
| `supabase/functions/_shared/entities.ts` | Серверная трансформация «план → сущности»: создание project/board/columns/nodes/edges (service_role), идемпотентно. |
| `supabase/functions/_shared/supabase.ts` | Admin-клиент (service_role) + user-клиент (по JWT), общие хелперы. |
| `supabase/functions/git-webhook/index.ts` | Приём вебхуков: подпись → `git_webhook_deliveries` (idempotent) → autolink → upsert `git_links`. |
| `supabase/functions/git-import/index.ts` | Импорт репозитория: снапшот дерева/языков/коммитов → вывод областей → запись сущностей. |
| `supabase/functions/ai-dispatch/index.ts` | Прогон диспетчера: контекст-подграф → LLM (JSON) → `ai_runs` + `agent_actions(proposed)`. |
| `supabase/functions/embed-nodes/index.ts` | Пакетные эмбеддинги узлов без `embedding` → запись `nodes.embedding`. |

### Конфиг
- `supabase/config.toml`: секции `[functions.git-webhook] verify_jwt = false`
  (подпись проверяем сами), остальные — `verify_jwt = true`.
- `.env.example` для функций: `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`,
  `LLM_EMBED_MODEL`, `SUPABASE_SERVICE_ROLE_KEY`.

## 3. Ключевые контракты

```
// providers.ts
type GitProvider = "github" | "gitlab" | "gitea" | "bitbucket";
interface GitAdapter {
  getSnapshot(ref: {owner:string;name:string}, branch?: string): Promise<RepoSnapshot>;
  verifyWebhook(headers: Headers, rawBody: string): Promise<boolean>;
  parseWebhook(event: string, payload: unknown): ParsedWebhook;
}

// llm.ts
chat(cfg, messages, { json?: boolean; schema?: object; temperature?: number }) 
  -> { text: string; json?: unknown; usage: { promptTokens: number; completionTokens: number } }
embed(cfg, inputs: string[], model?) -> number[][]
```

## 4. Границы (не делаем в этом этапе)

- pgflow/pgmq-оркестрация и Realtime-триггеры — отдельный этап (описаны в доке).
- Реальный бэкенд в веб-приложении: клиентские экраны остаются в demo-режиме,
  но получают слой-обёртку `apps/web/src/lib/api/` с типизированными вызовами
  функций (только если не ломает demo-режим).
- Никаких коммитов/пушей.

## 5. Критерии приёмки

- Обе доки написаны как реальные инструкции: env, шаги, SQL/RPC, чек-листы,
  обработка ошибок и лимитов, безопасность.
- Миграция `13_agents` консистентна со схемой (FK, RLS, гранты, touches).
- Edge Functions самодостаточны (Deno-импорты, без внешних npm-зависимостей),
  проверяют подпись, идемпотентны, не логируют секреты, не обходят RLS для
  пользовательских операций.
- `cd apps/web && npx tsc --noEmit`, `npm run lint`, `npm run build` — чисто
  (веб не ломается).
- Deno-функции проходят статическую проверку синтаксиса/импортов настолько,
  насколько это возможно без рантайма; отклонения отмечены в отчёте.
