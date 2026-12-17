import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const features = [
  {
    href: "/graph",
    title: "Граф работ",
    description:
      "Задачи, документы, коммиты и портфолио — узлы одного графа со связями blocks / relates_to. Интерактивное полотно с фокусом на узле.",
  },
  {
    href: "/brain",
    title: "AI-диспетчер",
    description:
      "Контекстная капсула из подграфа, AI-разбор со ссылками на доказательства и guardrails, которые нельзя обойти.",
  },
  {
    href: "/integrations",
    title: "Git-интеграции",
    description:
      "GitHub, GitLab и Gitea: коммиты и MR автоматически привязываются к задачам по ключу BRAIN-123. Живой autolink playground.",
  },
  {
    href: "/portfolio",
    title: "Portfolio Forge",
    description:
      "Сборка персональной страницы портфолио из завершённых задач, коммитов и артефактов. Три темы и публикация в один клик.",
  },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 opacity-70 bg-[radial-gradient(circle_at_15%_0%,color-mix(in_oklab,var(--primary)_12%,transparent),transparent_32%),radial-gradient(circle_at_90%_25%,color-mix(in_oklab,var(--chart-2)_9%,transparent),transparent_30%)]" />

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8">
        <header className="flex items-center justify-between border-b border-border pb-6">
          <Logo />
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/why"
              className="hidden h-9 items-center rounded-lg px-3 text-sm text-muted-foreground transition hover:bg-muted/40 hover:text-foreground sm:inline-flex"
            >
              Почему мы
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
              Начать
              <ArrowRight className="size-3.5" />
            </Link>
          </nav>
        </header>

        <section className="flex flex-1 flex-col justify-center py-16">
          <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-primary/25 bg-primary/[0.06] px-3 py-1 text-xs font-medium text-accent-cyan">
            <Sparkles className="size-3.5" />
            AI-native project operating system
          </div>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            Канбан, который знает{" "}
            <span className="text-primary">контекст всего проекта</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground">
            Задачи, код, документация и портфолио живут в едином связном графе.
            AI работает не с отдельной карточкой, а с подграфом проекта.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              Создать аккаунт
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-5 text-sm text-foreground/90 transition hover:border-primary/30 hover:bg-muted/40 hover:text-foreground"
            >
              Открыть живое демо
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </section>

        <section className="grid gap-4 pb-12 sm:grid-cols-2">
          {features.map((feature) => (
            <Link
              key={feature.title}
              href={feature.href}
              className="group rounded-2xl border border-border bg-card/50 p-5 transition hover:border-primary/25 hover:bg-muted/40"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-medium text-foreground">{feature.title}</h2>
                <ArrowUpRight className="size-4 text-muted-foreground/70 transition group-hover:text-accent-cyan" />
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {feature.description}
              </p>
            </Link>
          ))}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground">
          <span>Project Brain · Next.js 15 · Supabase</span>
          <span>
            <Link href="/why" className="text-muted-foreground hover:text-accent-cyan">
              Чем мы отличаемся
            </Link>{" "}
            · 6 интерактивных экранов
          </span>
        </footer>
      </div>
    </main>
  );
}
