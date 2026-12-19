# AI-диспетчеры NodiFly

Примените миграции по `20261216000013_agents.sql`. В Supabase Edge Functions → Secrets задайте `LLM_BASE_URL=https://api.openai.com/v1`, `LLM_API_KEY`, `LLM_MODEL=gpt-4o-mini`, `LLM_EMBED_MODEL=text-embedding-3-small`. Нужны совместимые endpoints Chat Completions со строгой JSON Schema и Embeddings с размерностью 1536. В hosted Supabase доступны `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`; локально заполните копию `.env.example`. Разверните `supabase functions deploy ai-dispatch` и `supabase functions deploy embed-nodes`.

Ключи LLM и `service_role` доступны только серверу. Запретите их передачу в `NEXT_PUBLIC_*`, браузер и журналы. Ограничьте получателей данных проекта на уровне сети и договора с поставщиком. Перед включением исключите из узлов секреты и персональные данные: функции отправляют заголовки и фрагменты содержимого внешней модели.

## Каталог

| `AgentKind` / `agent_configs.kind` | Задача | `ai_runs.kind` |
|---|---|---|
| blockers | Открытые зависимости | suggest_blockers |
| context | Сводка по узлу | summarize_thread |
| acceptance | Критерии приёмки | generate_task |
| decompose | Подзадачи | generate_subtasks |
| sync | Сверка изменений с задачей | review_mr |
| risk | Риски проекта | suggest_blockers |
| release | Изменения для релиза | generate_changelog |

```sql
insert into public.agent_configs(project_id,kind,name,scope,autonomy)
values ($1,'blockers','Зависимости','Проверить API перед выпуском',30)
on conflict (project_id,kind) do update set enabled=true;
```

Функция использует серверную модель, `enabled` и `scope`. Уровень `autonomy` не разрешает автоматическую запись. Для версий организационных инструкций храните шаблоны в `prompt_templates`. Пример выбора в расширении диспетчера через JWT и RLS:

```sql
select t.template,t.variables from public.prompt_templates t
join public.projects p on p.org_id=t.org_id
where p.id=$1 and t.name='blockers-v1' and t.kind='suggest_blockers';
```

Разрешайте подстановку только перечисленных переменных, например `title`. Передавайте результат как данные `user`, фиксируйте версию в `input_context`. В базовой поставке системная инструкция задана каталогом в коде.

## Контракты Edge Functions

Оба вызова принимают `POST`, `Content-Type: application/json`, `Authorization: Bearer <JWT>` и `apikey: <anon key>`. Нужны членство и право записи в проект. Контекст читает клиент с JWT. Сервер создаёт запись запуска после проверки `agent_can_write`.

```bash
curl -fsS "$SUPABASE_URL/functions/v1/ai-dispatch" -H "Authorization: Bearer $JWT" \
  -H "apikey: $SUPABASE_ANON_KEY" -H 'Content-Type: application/json' \
  -d "{\"projectId\":\"$PROJECT\",\"agentKind\":\"blockers\",\"nodeId\":\"$NODE\"}"
```

`nodeId` необязателен. Пример ответа:

```json
{"runId":"93153c20-5fdb-484a-a422-10c52a23bca3","actionIds":["cc712354-3448-4d64-8ac8-735cb87f811c"]}
```

`POST /functions/v1/embed-nodes`:

```json
{"projectId":"d446318f-e719-41d0-9de8-483fcad534e7","limit":32}
```

```json
{"runId":"5d366c62-72f4-471e-bacd-2ef5044f8cb5","processed":16}
```

`limit` — 1–128, по умолчанию 32. Повторяйте, пока не останется строк с `embedding is null`. При ошибке обработки ответ 502 содержит `runId` и краткую причину. Перед повтором проверьте результат предыдущего запуска: диспетчер может создать новые предложения.

## Запросы OpenAI и проверка

`POST $LLM_BASE_URL/chat/completions`, `Authorization: Bearer $LLM_API_KEY`, `Content-Type: application/json`. Минимальный пример строгой схемы:

```json
{
  "model":"gpt-4o-mini",
  "messages":[{"role":"system","content":"Найди блокеры. Верни предложения."},{"role":"user","content":"NF-8 ждёт NF-7"}],
  "response_format":{"type":"json_schema","json_schema":{"name":"actions","strict":true,"schema":{
    "type":"object","additionalProperties":false,"required":["actions"],
    "properties":{"actions":{"type":"array","items":{"type":"object","additionalProperties":false,
      "required":["kind","summary","detail"],"properties":{"kind":{"type":"string","enum":["analyze","propose","edit","verify","release"]},"summary":{"type":"string"},"detail":{"type":"string"}}}}}
  }}}
}
```

```json
{"model":"gpt-4o-mini","choices":[{"finish_reason":"stop","message":{"role":"assistant","content":"{\"actions\":[{\"kind\":\"verify\",\"summary\":\"Проверить NF-7\",\"detail\":\"Подтвердить готовность API\"}]}"}}],"usage":{"prompt_tokens":182,"completion_tokens":41}}
```

Диспетчер отклоняет отказ, обрыв, невалидный JSON, лишние поля, неизвестный вид действия, более 10 предложений, пустую сводку и превышение 500/4000 символов для `summary`/`detail`. Идентификаторы проекта и узла задаёт сервер. Текст рассматривайте как недоверенный, экранируйте при выводе. Не выполняйте SQL и команды из ответа.

`POST $LLM_BASE_URL/embeddings` с теми же заголовками. Для краткости запрос ниже явно задаёт размерность 3; в рабочем запросе опустите `dimensions`, чтобы получить 1536 значений от `text-embedding-3-small`.

```json
{"model":"text-embedding-3-small","input":["NF-7: подготовить API"],"dimensions":3}
```

```json
{"object":"list","data":[{"object":"embedding","index":0,"embedding":[0.6,-0.8,0.0]}],"model":"text-embedding-3-small","usage":{"prompt_tokens":9,"total_tokens":9}}
```

## Контекст и RAG

1. С `nodeId` проверьте принадлежность узла проекту. Диспетчер вызывает `get_node_subgraph(p_node_id,p_depth=2)` и `get_node_blockers(p_node_id)`. Без узла выбирает до 12 последних задач и документов. Общий бюджет контекста — 32 000 символов.
2. `embed-nodes` отправляет по 16 текстов `title + content`, проверяет порядок, конечность чисел и длину вектора. Сервер обновляет `nodes.embedding` строкой `JSON.stringify(vector)` формата pgvector `[0.1,...]` при совпадении проекта, `updated_at` и пустом векторе. После изменения текста сбрасывайте embedding в NULL; при смене модели переиндексируйте весь проект.
3. Для семантического расширения получите вектор вопроса той же моделью и вызовите через пользовательский клиент `user.rpc('match_nodes',{p_query_embedding:JSON.stringify(vector),p_project_id:projectId,p_match_count:5})`. Объедините с графом по UUID, удалите дубликаты и ограничьте длину перед `chat()`. Автоматический поиск `match_nodes` в базовом диспетчере выключен.

## Предложение → решение → применение

`ai-dispatch` сохраняет только `agent_actions(state='proposed')`. Участник с правом записи видит текст и подтверждает конкретное действие через JWT:

```sql
update public.agent_actions set state='approved',decided_by=auth.uid(),decided_at=now()
where id=$1 and project_id=$2 and state='proposed' returning id;
```

Для отказа используйте `rejected`. Применение — отдельная операция доверенного обработчика: заблокируйте строку `for update`, проверьте `approved`, актуальные права, версию узла и разрешённые поля. Запишите согласованное изменение и `applied_at`, `state='applied'` в одной транзакции. При откате зафиксируйте `failed` отдельно. В текущей поставке обработчика применения нет. Миграция проверяет переход в `done` триггером PostgreSQL после вычисления статуса из колонки: любой блокер со статусом, отличным от `done`, включая NULL, отменяет переход.

## Учёт и контроль

Синхронный запуск: `running → succeeded | failed`. Для очереди доступны `pending` и `cancelled`. `ai_runs` хранит инициатора, время, модель, идентификаторы входа, результат, `tokens_in`, `tokens_out` и `cost_usd`. Расчёт: `(вход × тариф входа + выход × тариф выхода) / 1 000 000`. Обновляйте таблицу `estimateCost` по договору; резервная оценка — $1/$3 за миллион. При отсутствии `usage` или обрыве сверяйте расход со счётом провайдера.

```sql
select model,status,count(*),sum(cost_usd),avg(finished_at-started_at)
from public.ai_runs where project_id=$1 and started_at>now()-interval '1 day'
group by model,status;
```

- [ ] Проверены отказ для читателя, чужой `nodeId` и выключенный агент.
- [ ] Векторы имеют 1536 измерений; повторный запуск пропускает заполненные строки.
- [ ] Подтверждение не меняет узел автоматически; открытый блокер запрещает `done` в БД.
- [ ] Настроены лимиты запросов и расходов, оповещения по 429, ошибкам и зависшим `running`. В логах только идентификаторы, длительность и счётчики.
