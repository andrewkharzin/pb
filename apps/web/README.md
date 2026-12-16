# Project Brain — web

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS 4.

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
│   ├── workspace/            # sidebar, topbar, command palette ⌘K
│   ├── ui/                   # badge, panel, page-header, avatar, progress
│   └── brand/logo.tsx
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
