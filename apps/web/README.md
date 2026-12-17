# NodiFly — web

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS 4, UI на shadcn.

## Дизайн-система

Компоненты — shadcn (`components.json`, `src/components/ui/*`), тема — «neural»:
две палитры — светлая «daylight lab» (по умолчанию в `:root`) и тёмная
«deep space» (`.dark`): нейтральные поверхности с космическим уклоном, hairline-
границы, electric-cyan акцент, violet/magenta вторичные, плотные отступы,
компактные радиусы, табличные цифры. Токены объявлены в `src/app/globals.css`
(`--background`, `--card`, `--primary`, `--accent-*`, `--sidebar*` и т.д.) и
используются через утилиты Tailwind (`bg-card`, `text-muted-foreground`,
`border-border`, `text-accent-cyan`).

Шрифты: **Inter** для основного текста, **Exo 2** для заголовков (кириллица +
латиница, sci-fi display) и **Orbitron** для латинского бренда `NodiFly`
(подключаются через `next/font` в `src/app/layout.tsx`).

### Палитры

Помимо базовой темы «Neural» доступны четыре премиальные палитры — каждая со
светлой и тёмной схемой. Выбираются через `data-palette` на `<html>` и хранятся
в `localStorage` (`nf-palette`); переключатель — в меню оформления
(`src/components/theme/theme-toggle.tsx`) рядом с выбором темы:

| `data-palette` | Характер | Акцент |
|---|---|---|
| *(нет / `neural`)* | космос, глубокий индиго | electric-cyan |
| `ember` | тёплый графит | amber / bronze |
| `indigo` | глубокий navy | periwinkle / orchid |
| `jade` | графит | emerald / teal |
| `slate` | executive-нейтралы | один сдержанный акцент |

Токен `--glow-color` задаёт силу свечения для каждой палитры: премиальные
варианты держат его приглушённым, поэтому глубина создаётся hairline-границами и
мягкими тенями (`.nf-glow`), а не неоновыми ореолами.

Переключатель темы (`src/components/theme/theme-toggle.tsx`) — светлая / тёмная /
системная, хранится в `localStorage` (`pb-theme`), по умолчанию тёмная. Инлайн-скрипт
в `src/app/layout.tsx` применяет тему до первой отрисовки, поэтому вспышки нет.

Сайдбар построен на `Sidebar` из shadcn: сворачивается до иконок (`collapsible="icon"`),
состояние сохраняется в cookie, `⌘B` — свернуть/развернуть, `⌘K` — командная
палитра. Переключение проекта и профиль — через `DropdownMenu`; на мобильных
сайдбар превращается в `Sheet`.

## Запуск

```bash
npm install
cp .env.example .env.local
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000).

> Для локального Supabase значения `NEXT_PUBLIC_SUPABASE_URL` и
> `NEXT_PUBLIC_SUPABASE_ANON_KEY` можно взять из вывода `npm run db:status`
> в корне репозитория.
>
> Без этих переменных окружения рабочее пространство открывается в
> demo-режиме на фикстурах (`src/lib/demo/data.ts`), а auth-защита отключена.

## Страницы

- `/` — лендинг;
- `/why` — манифест и сравнение с трекерами;
- `/login`, `/register`, `/auth/callback` — Supabase Auth;
- `/dashboard` — пульт проекта (Pulse, AI Radar, критическая цепочка);
- `/board` — канбан с drag & drop и guardrail на завершение заблокированных задач;
- `/graph` — интерактивный граф связей с инспектором узла;
- `/brain` — AI-диспетчер: конструктор контекстной капсулы и AI-разбор;
- `/portfolio` — Portfolio Forge: темы, предпросмотр, публикация;
- `/integrations` — Git-провайдеры, Autolink playground, вебхуки.

## Структура

```
src/
├── app/
│   ├── (app)/
│   │   ├── layout.tsx        # сессия или demo-режим + WorkspaceShell
│   │   ├── dashboard/
│   │   ├── board/
│   │   ├── graph/
│   │   ├── brain/
│   │   ├── portfolio/
│   │   └── integrations/
│   ├── why/page.tsx
│   ├── auth/callback/route.ts
│   ├── login/page.tsx
│   ├── register/page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── auth/                 # shell, forms, password input/strength, alert, submit
│   ├── board/                # канбан, guardrails, quick add, копирование капсулы
│   ├── brain/                # контекстная капсула, AI-разбор, журнал прогонов
│   ├── graph/                # SVG-граф, фильтры, инспектор
│   ├── integrations/         # провайдеры, autolink, доставки
│   ├── portfolio/            # темы, DAG-генерация, публикация
│   ├── workspace/            # shadcn sidebar (icon-collapse), topbar, ⌘K палитра
│   ├── ui/                   # shadcn primitives + badge, panel, page-header, avatar, progress
│   └── brand/logo.tsx
├── hooks/
│   └── use-mobile.ts         # определение мобильного вьюпорта для сайдбара
├── lib/
│   ├── auth/                 # schemas, actions, errors, redirect, types
│   ├── demo/data.ts          # demo-граф, AI-прогоны, портфолио, интеграции
│   ├── hooks/                # usePasswordVisibility
│   ├── supabase/             # client.ts, server.ts, middleware.ts, env.ts
│   └── utils.ts
└── middleware.ts             # обновление сессии и защита (app)
```

## Команды

- `npm run dev` — dev-сервер (Turbopack);
- `npm run build` — production build;
- `npm run lint` — ESLint.
