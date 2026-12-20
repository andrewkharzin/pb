# Вход через OAuth: Google и GitHub

Провайдеры включены в коде (`supabase/config.toml`, `[auth.external.*]`). Реальные
client id/secret нигде в репозитории не хранятся: локально — `supabase/.env.local`,
в managed-проекте — Dashboard → Authentication → Providers.

## Что уже готово в приложении

| Место | Что делает |
|---|---|
| `lib/auth/providers.ts` | Список включённых провайдеров (`google`, `github`) и type guard. |
| `lib/auth/actions.ts` → `oauthAction` | Редирект на `/auth/v1/authorize?provider=…&redirect_to=/auth/callback?next=…`. Origin берётся из заголовков запроса, `next` проходит через `safeNextPath`. |
| `components/auth/oauth-buttons.tsx` | Кнопки на страницах входа и регистрации (иконки инлайн-SVG). |
| `app/auth/callback/route.ts` | `exchangeCodeForSession(code)` → редирект на `next` (по умолчанию `/onboarding`). |
| `private.handle_new_user()` | Заполняет профиль из метаданных провайдера (см. ниже). |

`oauthAction` редиректит на `/authorize` вручную, а не через
`signInWithOAuth`: в server action нет браузерного клиента, а Origin из заголовков
запроса нельзя подменить ответом GoTrue.

## Шаги подключения провайдера

1. Создать OAuth-приложение у провайдера.
   - **Google**: Google Cloud → APIs & Services → Credentials → OAuth client ID (Web application).
   - **GitHub**: GitHub → Settings → Developer settings → OAuth Apps → New OAuth App.
   - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
     (локально — `http://127.0.0.1:54321/auth/v1/callback`).
2. Записать client id/secret.
   - **Локально** (`supabase/.env.local`, в `.gitignore`, образец — `supabase/.env.example`):
     ```dotenv
     SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=
     SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET=
     SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID=
     SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_SECRET=
     ```
     Затем `supabase stop && supabase start`.
   - **Managed-проект**: Dashboard → Authentication → Providers → включить и вставить значения.
3. В Dashboard → Authentication → URL Configuration добавить в Redirect URLs сайт и поддомены:
   `https://nodifly.dev/**`, `https://*.nodifly.dev/**`, локально `http://localhost:3000/**`.
   Без этого `redirect_to` будет отклонён и пользователь вернётся с `?error=oauth`.
4. В Google/GitHub приложение добавить тестовых пользователей, пока оно не опубликовано.

## Как заполняется профиль

`private.handle_new_user()` (миграция `20261216000021_oauth_profiles.sql`) читает
метаданные провайдера, а не только email:

| Поле профиля | Порядок источников |
|---|---|
| `username` / `subdomain` | `user_name` (GitHub) → `preferred_username` → локальная часть email → `user` |
| `display_name` | `display_name` → `full_name` → `name` → локальная часть email |
| `avatar_url` | `avatar_url` (GitHub) → `picture` (Google) |

Поддомен из метаданных (`raw_user_meta_data ->> 'subdomain'`) имеет приоритет над
автоподбором. Если база занята, подбирается числовой суффикс (`voronov83` →
`voronov83-2`); занятое имя при регистрации отклоняется: Google/GitHub сохранение
профиля падает с `23505`, аккаунт не создаётся.

## Привязка аккаунтов

- Если email от провайдера совпадает с существующим и он подтверждён (`identity_data.email_verified`),
  Supabase связывает вход с тем же пользователем — отдельная таблица не нужна.
- GitHub без публичного email приходит как `<login>@users.noreply.github.com`; handle всё
  равно берётся из `user_name`, поэтому профиль и поддомен остаются осмысленными.
- Google-пользователь, у которого уже есть пароль, после входа через Google может
  задать пароль/сменить провайдера в настройках Supabase Auth.

## Проверка

```bash
# 1. authorize-URL без секретов (должен редиректить на провайдера)
curl -sI "$SUPABASE_URL/auth/v1/authorize?provider=github&redirect_to=https://nodifly.dev/auth/callback" \
  | grep -i location

# 2. after-login: профиль создан с ником и аватаром
# select username, display_name, avatar_url, subdomain from identity.profiles order by created_at desc limit 3;

# 3. поддомен зарезервирован/занят по-прежнему виден
# select public.subdomain_available('voronov83');
```

Ошибки OAuth показываются на страницах входа (`?error=oauth`) и регистрации.
