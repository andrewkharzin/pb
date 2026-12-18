import type { Metadata } from "next";
import {
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  BriefcaseBusiness,
  Check,
  Command,
  GitBranch,
  Layers,
  Network,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export const metadata: Metadata = {
  title: "Почему NodiFly — не ещё один трекер",
  description:
    "Граф контекста, AI-guardrails, автолинковка Git и портфолио из доказательств — чем NodiFly отличается от Jira, Linear и Notion.",
};

const comparison = [
  {
    label: "AI-агенты",
    old: "Чат-бот отвечает текстом и ничего не делает",
    ours: "Агент — узел графа: роль, права, журнал действий и подтверждение человеком для записи и релиза",
  },
  {
    label: "Результат",
    old: "Сколько карточек закрыто",
    ours: "Сколько денег и репутации принёс проект: воронка ценности, импульс и публичное доказательство в Portfolio Forge",
  },
  {
    label: "Единица работы",
    old: "Карточка в колонке с текстом и вложениями",
    ours: "Узел графа: задача, документ, коммит, MR или страница портфолио",
  },
  {
    label: "Контекст для AI",
    old: "Заголовок, описание и то, что успели скопировать в чат",
    ours: "Подграф: блокеры, ADR, Git-ссылки, соседние задачи и ревизии",
  },
  {
    label: "Связь с кодом",
    old: "Ручное прикрепление ссылок и вечная рассинхронизация",
    ours: "Вебхук находит NF-123 в коммите или ветке и создаёт git_link",
  },
  {
    label: "Инварианты",
    old: "Договорённости в чате и надежда на дисциплину",
    ours: "Guardrails в БД и AI-диспетчере: нельзя закрыть задачу с блокером",
  },
  {
    label: "Память решений",
    old: "Тонет в комментариях, созвонах и закрытых тикетах",
    ours: "ADR-узлы, audit_log и embeddings — решения остаются в графе",
  },
  {
    label: "Портфолио",
    old: "Отдельный конструктор, куда вручную переписывают проекты",
    ours: "Portfolio Forge собирает страницу из завершённых задач и коммитов",
  },
  {
    label: "Realtime",
    old: "Подписка на изменения таблиц и лишние данные клиенту",
    ours: "Broadcast в project:<id> с проверкой доступа через RLS",
  },
];

const problems = [
  {
    icon: Layers,
    title: "Карточка теряет контекст",
    text: "Трекер знает статус, но не знает, почему задача появилась, что её блокирует и какие решения уже приняты. AI получает пустую оболочку.",
  },
  {
    icon: GitBranch,
    title: "Код живёт отдельно",
    text: "Коммиты, ветки и MR лежат в Git, задачи — в трекере, документация — в вики. Связи между ними держатся на ручном труде и памяти людей.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Портфолио пишется с нуля",
    text: "Результаты работы уже есть в задачах и коммитах, но в резюме и кейсы они попадают как пересказ по памяти — без доказательств.",
  },
];

const differentiators = [
  {
    icon: ShieldCheck,
    title: "Канбан с guardrails",
    text: "Попробуйте перетащить заблокированную задачу в «Готово» — AI-диспетчер остановит и объяснит причину.",
    href: "/board",
    accent: "text-accent-rose",
  },
  {
    icon: Network,
    title: "Живой граф контекста",
    text: "Интерактивное полотно, где blocks, документы и коммиты подсвечиваются вокруг выбранного узла.",
    href: "/graph",
    accent: "text-accent-cyan",
  },
  {
    icon: Sparkles,
    title: "Контекстная капсула",
    text: "Один клик превращает подграф задачи в компактный промпт с доказательствами, а не простыню из чатов.",
    href: "/brain",
    accent: "text-accent-violet",
  },
  {
    icon: BrainCircuit,
    title: "AI-разбор со ссылками",
    text: "План действий, риски и evidence-ключи. Каждый вывод опирается на узел графа, а не на фантазию модели.",
    href: "/brain",
    accent: "text-accent-emerald",
  },
  {
    icon: BriefcaseBusiness,
    title: "Evidence-first Portfolio Forge",
    text: "Темы, сторителлинг и блоки собираются из реальных задач, коммитов и документов. Черновик можно опубликовать.",
    href: "/portfolio",
    accent: "text-accent-amber",
  },
  {
    icon: GitBranch,
    title: "Git autolink и вебхуки",
    text: "Идемпотентные доставки, привязка по ключу задачи, секреты только в Vault. Попробуйте playground.",
    href: "/integrations",
    accent: "text-accent-cyan",
  },
  {
    icon: Command,
    title: "Command palette ⌘K",
    text: "Быстрый переход по разделам и действиям из любого экрана — без мыши и лишних кликов.",
    href: "/dashboard",
    accent: "text-foreground/90",
  },
  {
    icon: Target,
    title: "AI Radar и критическая цепочка",
    text: "Обзор показывает, что именно блокирует спринт и какие задачи разблокируются первыми.",
    href: "/dashboard",
    accent: "text-accent-violet",
  },
];

export default function WhyPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 opacity-70 bg-[radial-gradient(circle_at_15%_0%,color-mix(in_oklab,var(--primary)_12%,transparent),transparent_34%),radial-gradient(circle_at_88%_12%,color-mix(in_oklab,var(--chart-2)_9%,transparent),transparent_32%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.18] [background-image:linear-gradient(to_right,rgba(148,163,184,0.3)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.3)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_top,black_10%,transparent_65%)]" />

      <header className="relative border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden h-9 items-center rounded-lg px-3 text-sm text-muted-foreground transition hover:bg-muted/40 hover:text-foreground sm:inline-flex"
            >
              На главную
            </Link>
            <ThemeToggle />
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-lg px-3 text-sm text-foreground/90 transition hover:bg-muted/40 hover:text-foreground"
            >
              Войти
            </Link>
            <Link
              href="/register"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              Создать аккаунт
              <ArrowRight className="size-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-5 sm:px-6">
        <section className="py-16 sm:py-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/[0.06] px-3 py-1 text-xs text-accent-cyan">
            <Sparkles className="size-3.5" />
            Манифест NodiFly
          </div>
          <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
            Не ещё один трекер.{" "}
            <span className="text-primary">Операционная система контекста.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground">
            Jira, Linear и Notion отлично считают статусы. Но они не знают, что
            задача связана с коммитом, ADR и заблокирована другой задачей. Мы
            храним не карточки, а граф — и строим вокруг него AI, Git и
            портфолио.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              Открыть рабочее пространство
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/board"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-5 text-sm text-foreground/90 transition hover:border-border hover:bg-muted/40 hover:text-foreground"
            >
              Попробовать guardrail на канбане
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
            {[
              "Graph-native",
              "AI guardrails",
              "Evidence-first portfolio",
              "Git autolink",
              "Supabase RLS",
            ].map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/50 px-3 py-1.5"
              >
                <Check className="size-3 text-accent-emerald" />
                {item}
              </span>
            ))}
          </div>
        </section>

        <section className="border-t border-border py-14">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-accent-cyan">
            Знакомая боль
          </p>
          <h2 className="mt-3 max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            Почему обычные трекеры буксуют, когда приходит AI
          </h2>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {problems.map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="rounded-2xl border border-border bg-card/50 p-5"
              >
                <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-muted/30">
                  <Icon className="size-4 text-foreground/90" />
                </span>
                <h3 className="mt-4 text-sm font-medium text-foreground">{title}</h3>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-t border-border py-14">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-accent-cyan">
            Сравнение
          </p>
          <h2 className="mt-3 max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            Карточка против узла графа
          </h2>

          <div className="mt-7 overflow-hidden rounded-2xl border border-border bg-muted/20">
            <div className="hidden grid-cols-[1.05fr_1fr_1.3fr] gap-4 border-b border-border bg-card/50 px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground md:grid">
              <span>Что сравниваем</span>
              <span>Обычный трекер</span>
              <span className="text-accent-cyan">NodiFly</span>
            </div>
            {comparison.map((row) => (
              <div
                key={row.label}
                className="grid gap-2 border-b border-border px-5 py-4 last:border-b-0 md:grid-cols-[1.05fr_1fr_1.3fr] md:gap-4"
              >
                <p className="text-xs font-medium text-foreground">
                  {row.label}
                </p>
                <p className="text-[11px] leading-5 text-muted-foreground">
                  <span className="mr-1.5 text-muted-foreground/70 md:hidden">
                    Обычно:
                  </span>
                  {row.old}
                </p>
                <p className="text-[11px] leading-5 text-foreground/90">
                  <span className="mr-1.5 inline-flex items-center gap-1 text-accent-cyan md:hidden">
                    NodiFly:
                  </span>
                  <span className="hidden items-center gap-1.5 md:inline-flex">
                    <Zap className="mr-0.5 inline size-3 shrink-0 text-accent-cyan" />
                  </span>
                  {row.ours}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-border py-14">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-accent-cyan">
            Фишки, которые можно потрогать
          </p>
          <h2 className="mt-3 max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            Не слайды — живые интерактивные экраны
          </h2>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {differentiators.map(({ icon: Icon, title, text, href, accent }) => (
              <Link
                key={title}
                href={href}
                className="group rounded-2xl border border-border bg-card/50 p-5 transition hover:border-primary/25 hover:bg-muted/40"
              >
                <div className="flex items-center justify-between">
                  <Icon className={`size-4 ${accent}`} />
                  <ArrowUpRight className="size-3.5 text-muted-foreground/70 transition group-hover:text-foreground" />
                </div>
                <h3 className="mt-4 text-sm font-medium text-foreground">{title}</h3>
                <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
                  {text}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <section className="pb-20">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-card/60 p-7 sm:p-10">
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-accent-cyan">
                  Попробуйте сами
                </p>
                <h2 className="mt-3 max-w-xl text-2xl font-semibold tracking-tight sm:text-3xl">
                  Откройте демо и сломайте пару инвариантов
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
                  Перетащите заблокированную задачу в «Готово», соберите
                  контекстную капсулу, переключите тему портфолио и
                  опубликуйте черновик. Всё работает в браузере.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
                <Link
                  href="/board"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                >
                  Открыть канбан
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 text-sm text-foreground transition hover:border-border hover:bg-muted/40"
                >
                  Создать аккаунт
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-[11px] text-muted-foreground/70 sm:px-6">
          <span>NodiFly · граф задач, кода и документации</span>
          <div className="flex gap-4">
            <Link href="/" className="hover:text-foreground">
              Главная
            </Link>
            <Link href="/login" className="hover:text-foreground">
              Вход
            </Link>
            <Link href="/dashboard" className="hover:text-foreground">
              Демо
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
