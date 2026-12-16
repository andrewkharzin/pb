import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";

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
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(34,211,238,0.14),transparent_32%),radial-gradient(circle_at_90%_25%,rgba(139,92,246,0.12),transparent_30%)]" />

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8">
        <header className="flex items-center justify-between border-b border-white/10 pb-6">
          <Logo />
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/why"
              className="hidden h-9 items-center rounded-lg px-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white sm:inline-flex"
            >
              Почему мы
            </Link>
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-lg px-3 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              Войти
            </Link>
            <Link
              href="/register"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 text-sm font-semibold text-slate-950 transition hover:brightness-110"
            >
              Начать
              <ArrowRight className="size-3.5" />
            </Link>
          </nav>
        </header>

        <section className="flex flex-1 flex-col justify-center py-16">
          <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[0.07] px-3 py-1 text-xs font-medium text-cyan-200">
            <Sparkles className="size-3.5" />
            AI-native project operating system
          </div>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            Канбан, который знает{" "}
            <span className="bg-gradient-to-r from-cyan-300 via-cyan-200 to-violet-300 bg-clip-text text-transparent">
              контекст всего проекта
            </span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-slate-400">
            Задачи, код, документация и портфолио живут в едином связном графе.
            AI работает не с отдельной карточкой, а с подграфом проекта.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 to-blue-400 px-5 text-sm font-semibold text-slate-950 shadow-[0_12px_40px_-12px_rgba(34,211,238,0.75)] transition hover:brightness-110"
            >
              Создать аккаунт
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 px-5 text-sm text-slate-300 transition hover:border-cyan-400/30 hover:bg-white/5 hover:text-white"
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
              className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-cyan-400/25 hover:bg-white/[0.045]"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-medium text-white">{feature.title}</h2>
                <ArrowUpRight className="size-4 text-slate-600 transition group-hover:text-cyan-300" />
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                {feature.description}
              </p>
            </Link>
          ))}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-500">
          <span>Project Brain · Next.js 15 · Supabase</span>
          <span>
            <Link href="/why" className="text-slate-400 hover:text-cyan-300">
              Чем мы отличаемся
            </Link>{" "}
            · 6 интерактивных экранов
          </span>
        </footer>
      </div>
    </main>
  );
}
