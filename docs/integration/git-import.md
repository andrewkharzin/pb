# Импорт Git в NodiFly

Примените миграции по `20261216000013_agents.sql` включительно в Supabase с включённым Vault. Разверните `supabase functions deploy git-import` и `supabase functions deploy git-webhook`. Функции используют серверные переменные из `supabase/.env.example`. Для Gitea задайте `GITEA_BASE_URL=https://git.example.org` без `/api/v1`. Разрешайте исходящие запросы только к доверенным API.

## Доступ и события

| Сервис | Доступ на чтение и формат значения в Vault | Где включить webhook и что проверить |
|---|---|---|
| GitHub | GitHub App: установите на выбранные репозитории, выдайте Metadata, Contents, Issues, Pull requests: Read. Обновляйте installation token до истечения. Альтернативы: OAuth с `repo` для закрытых проектов или fine-grained PAT. Храните токен без префикса. | Settings → Webhooks → Add webhook, JSON. `X-Hub-Signature-256: sha256=<hex>`, `X-GitHub-Delivery`. |
| GitLab.com | PAT с `read_api` передаётся через `PRIVATE-TOKEN`; OAuth с `read_api` храните как `Bearer <token>`. В owner включите подгруппы. | Settings → Webhooks → Secret token. Сверить `X-Gitlab-Token` по HTTPS. Ключ повтора: `Idempotency-Key` или `X-Gitlab-Event-UUID`. |
| Gitea | Settings → Applications → token с `read:repository`, `read:issue`. Адаптер добавляет `Authorization: token`. | Settings → Webhooks → Gitea. `X-Gitea-Signature: <hex>`, `X-Gitea-Delivery`. |
| Bitbucket Cloud | OAuth Bearer: сохраните токен с чтением repositories, issues, pull requests. Для API token: `Basic <base64(email:token)>`. Устаревший app password использовал `username:app_password`; для новых подключений используйте API token. | Repository settings → Webhooks → Add webhook. `X-Hub-Signature: sha256=<hex>`, `X-Request-UUID`. |

Подготовьте **отдельный** случайный секрет webhook на каждую интеграцию. В Dashboard → Vault сохраните его и токен доступа, скопируйте два UUID. На доверенном сервере выполните параметризованный SQL (`$1` — организация, `$2` и `$3` — UUID секретов):

```sql
with project as (
  insert into workspace.projects(org_id,key,name) values ($1,'NF','API') returning id
)
insert into git.integrations(project_id,provider,repo_owner,repo_name,repo_url,
                                access_token_secret_id,webhook_secret_id)
select id,'github','acme','api','https://github.com/acme/api',$2,$3 from project
returning id,project_id;
```

Для существующего проекта передайте его UUID напрямую. Миграция ограничивает клиентское изменение интеграции полем `sync_enabled`; привязку секретов выполняет сервер. RPC `integration_secret(p_id,p_hook)` доступна только `service_role`: выбирает `webhook_secret_id` при `true`, иначе `access_token_secret_id`. Эквивалент чтения по выбранному UUID: `select decrypted_secret from vault.decrypted_secrets where id = $1`. Не публикуйте схему Vault в Data API. При ротации обновляйте значение в Vault, затем проверьте доставку.

Укажите URL `https://<ref>.supabase.co/functions/v1/git-webhook?provider=github&integrationId=<uuid>` с нужным провайдером. Подпишите события push, issues и открытие/изменение PR или MR. Выберите JSON, включите проверку TLS. Для GitHub, Gitea и Bitbucket считайте HMAC-SHA256 по исходному телу UTF-8 без повторной сериализации. Адаптер использует Web Crypto `verify`; GitLab передаёт общий секрет напрямую. Ограничьте размер тела и частоту запросов на входе.

## Контракты и граф

* `POST /functions/v1/git-import` — JWT участника с правом записи. Тело `{"integrationId":"<uuid>"}` либо `{"repoUrl":"https://github.com/acme/api","provider":"github","owner":"acme","name":"api"}`. URL должен однозначно выбрать существующую доступную интеграцию. Ответ `{"runId":"<uuid>","counts":{"boards":1,"columns":5,"nodes":18,"edges":4}}`. Журнал: `ai_runs.kind=generate_subtasks`, модель `git-snapshot`, расход 0.
* `POST /functions/v1/git-webhook?provider=…&integrationId=…` — исходный JSON провайдера, заголовки события и доставки, подпись; JWT отключён. Ошибка подписи → 401. После проверки сервер записывает `received` с путём репозитория. Конфликт `(provider,delivery_id)` → 200 `{"duplicate":true}`. Успех → `processed`, `{"links":1}`. Ошибка обработки → `failed`, HTTP 500. Полное тело не сохраняется.

| Источник | Результат |
|---|---|
| Проект интеграции | Одна основная доска kanban. Если основной вид другой, заранее согласуйте смену вида. Колонки: `backlog`, `todo`, `in_progress`, `review`, `done`. |
| Дерево, языки, ветка по умолчанию | `doc` с обзором и до 24 каталогов первого уровня. |
| Issue | `bug` по метке bug, иначе `task`; закрытые → done. Номер NodiFly назначает `assign_node_number()`. В плане подзадачи идут после родителей. |
| PR/MR, коммит | `pull_request` / `merge_request`, `commit`. Ссылка `#17` на импортированный issue даёт ребро `issue → implemented_by → изменение`. |
| Ветка, релиз | `branch`, `release` (для Bitbucket — тег). |

Каждая задача связана с обзором через `documented_in`. Подтверждённые зависимости задавайте как `blocks` от препятствия к зависимой задаче; `validate_edge` проверяет циклы. RPC `materialize_repo` блокирует проект на время транзакции и пропускает уже созданные `metadata.importKey`, сохраняя ручные правки. Повторный импорт добавляет новые сущности. Для `nodes.embedding` запустите [embed-nodes](ai-agents.md).

Webhook ищет `\b([A-Z][A-Z0-9]{1,9})-(\d+)\b` в тексте и именах веток. Ключ сверяется с ключом проекта интеграции, номер ищется только внутри него. `git_links` обновляются по `(integration_id,external_type,external_id,node_id)`.

## Проверка GitHub

В тестовом проекте `acme/api` подготовьте issue и убедитесь, что его номер в NodiFly — `NF-1`. Задайте `BASE=$SUPABASE_URL/functions/v1`, `JWT`, `ID` интеграции и локальный `GIT_WEBHOOK_SECRET` из тестового Vault. Не включайте трассировку shell.

```bash
curl -fsS "$BASE/git-import" -H "Authorization: Bearer $JWT" -H "apikey: $SUPABASE_ANON_KEY" \
  -H 'Content-Type: application/json' -d "{\"integrationId\":\"$ID\"}"
body='{"repository":{"full_name":"acme/api"},"commits":[{"id":"abc123","message":"NF-1: fix"}]}'
sig=$(printf %s "$body" | openssl dgst -sha256 -hmac "$GIT_WEBHOOK_SECRET" -binary | xxd -p -c 64)
delivery=$(uuidgen)
for attempt in 1 2; do
  curl -fsS "$BASE/git-webhook?provider=github&integrationId=$ID" -H 'Content-Type: application/json' \
    -H 'X-GitHub-Event: push' -H "X-GitHub-Delivery: $delivery" \
    -H "X-Hub-Signature-256: sha256=$sig" --data-binary "$body"
done
curl -fsS "$SUPABASE_URL/rest/v1/git_links?integration_id=eq.$ID&external_id=eq.abc123" \
  -H "apikey: $SUPABASE_ANON_KEY" -H "Authorization: Bearer $JWT"
```

## Лимиты и восстановление

Синхронный снимок запрашивает первую страницу по 50 записей, обрезает массив до 1000 элементов; дерево GitHub может иметь `truncated=true`. Для полной истории используйте фоновую очередь: сохраняйте курсор после каждой транзакции. GitHub — `Link rel=next`, GitLab — `X-Next-Page`, Gitea — `page/limit`, Bitbucket — `next` с проверкой origin и пути. Учитывайте `X-RateLimit-Remaining`, `RateLimit-Reset`, `Retry-After`: квота зависит от аккаунта и инстанса. При 429, 5xx и таймаутах повторите из очереди до пяти раз с задержкой 2, 4, 8, 16, 32 с и случайным сдвигом, соблюдая `Retry-After`. При 401/403 проверьте права и срок токена; 404/410 для отключённых issues или releases дают пустой список. Для `failed` или зависшего `received` проверьте ссылки, затем повторно отправьте исходное событие с новым идентификатором через доверенный источник. Автоматического повтора в функциях нет.

- [ ] Повторный импорт неизменного снимка вернул нулевые счётчики.
- [ ] Тест дал одну ссылку и один `duplicate`; неверная подпись дала 401.
- [ ] Проверены права, ротация, квоты, оповещения по `failed` и зависшим доставкам.
