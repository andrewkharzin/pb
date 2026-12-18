# NodiFly MCP server

NodiFly отдаёт свой граф задач внешним AI-клиентам (Claude Desktop, Cursor и
другим) через **Model Context Protocol**. Это делает сервис «источником истины»
для ассистентов команды: помощник читает актуальные задачи, блокеры и подграф
напрямую — без экспорта и ручных выгрузок.

## Где живёт

- Код: `supabase/functions/mcp/index.ts` (Supabase Edge Function, Deno).
- Транспорт: **Streamable HTTP** (JSON-RPC 2.0 `POST`), плюс `GET` для
  метаданных сервера.
- Порт локально: `http://localhost:54321/functions/v1/mcp`.

## Безопасность

- **Только чтение.** Ни один инструмент ничего не пишет.
- Каждый запрос выполняется **JWT вызывающего** (`Authorization: Bearer …`),
  поэтому **RLS Postgres решает, что видно**. `service_role` здесь не
  используется, RLS не обходится.
- Проект по умолчанию резолвится из доступных пользователю; если проектов
  несколько — инструмент просит `projectId` (см. `list_projects`).
- `verify_jwt = false` у функции — потому что проверка идёт внутри, нашим
  кодом, и без валидного Bearer запрос всё равно получает `401`.

## Инструменты

| Инструмент | Что возвращает |
|---|---|
| `list_projects` | Проекты пользователя: `id`, `key`, `name` |
| `project_summary` | Задачи по статусам, число заблокированных, последние AI-прогоны |
| `list_tasks` | Задачи проекта (ключ, название, статус, приоритет), фильтр по статусу |
| `get_task` | Задача по ключу `NF-24`: детали, блокеры, рёбра |
| `get_subgraph` | Подграф вокруг узла до глубины 1..5 |
| `list_blocked` | Заблокированные задачи и их открытые блокеры |

## Как подключить (Claude Desktop / Cursor)

Клиенту нужен заголовок `Authorization` с вашим JWT. Пример конфигурации
MCP-сервера (Claude Desktop `claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "nodifly": {
      "type": "http",
      "url": "https://<project-ref>.supabase.co/functions/v1/mcp",
      "headers": { "Authorization": "Bearer <ваш-JWT>" }
    }
  }
}
```

Пример ручного вызова:

```bash
curl -s https://<project-ref>.supabase.co/functions/v1/mcp \
  -H "Authorization: Bearer $JWT" \
  -H "content-type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_blocked","arguments":{}}}'
```

## Заметки

- Многошаговые LLM-прогоны сюда не входят: они живут в pgflow (см.
  `docs/flows.md`). MCP отдаёт готовые данные графа.
- Векторный поиск (`match_nodes`) требует эмбеддинг на входе, поэтому в MCP не
  выставлен: внешний клиент сам делает эмбеддинг и ходит в RPC напрямую.
- В этом окружении Edge Functions не запускаются: сервис Supabase локально не
  поднят, приложение работает в demo-режиме. Функция проверяется статически —
  это осознанное ограничение среды, а не приложения.
