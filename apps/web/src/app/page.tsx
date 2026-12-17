import {
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  GitBranch,
  LayoutGrid,
  Network,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { NeuralHero } from "@/components/landing/neural-hero";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const features = [
  {
    href: "/graph",
    title: "Граф работ",
    description:
      "Задачи, документы, коммиты и портфолио — узлы одного графа со связями blocks / relates_to.",
    icon: Network,
    accent: "text-accent-cyan",
  },
  {
    href: "/brain",
    title: "AI-диспетчер",
    description:
      "Контекстная капсула из подграфа, разбор со ссылками на доказательства и guardrails, которые нельзя обойти.",
    icon: Sparkles,
    accent: "text-accent-violet",
  },
  {
    href: "/integrations",
    title: "Git-интеграции",
    description:
      "GitHub, GitLab и Gitea: коммиты и MR сами привязываются к задачам по ключу NF-123 в коммите или ветке.",
    icon: GitBranch,
    accent: "text-accent-emerald",
  },
  {
    href: "/portfolio",
    title: "Portfolio Forge",
    description:
      "Персональная страница портфолио собирается из завершённых задач, коммитов и артефактов. Публикация в один клик.",
    icon: LayoutGrid,
    accent: "text-accent-amber",
  },
];

const signals = [
  { icon: BrainCircuit, label: "AI-native", value: "подграф вместо карточки" },
  { icon: ShieldCheck, label: "Guardrails", value: "нельзя закрыть с блокером" },
  { icon: GitBranch, label: "Git autolink", value: "NF-123 → git_link" },
  { icon: Network, label: "Единый граф", value: "задачи · код · доки" },
];

const pipeline = [
  { key: "01", title: "Соберите", text: "Задачи, документы и коммиты связаны в граф с типизированными рёбрами.", accent: "text-accent-cyan" },
  { key: "02", title: "Оцените", text: "AI-диспетчер видит подграф: блокеры, ADR, Git-ссылки — и не выдумывает.", accent: "text-accent-violet" },
  { key: "03", title: "Докажите", text: "Portfolio Forge превращает результат в кейс со ссылками на доказательства.", accent: "text-accent-magenta" },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* cosmos background layers */}
      <div className="pointer-events-none absolute inset-0 nf-stars opacity-70" />
      <div className="pointer-events-none absolute inset-0 nf-nebula opacity-[0.5]" />
      <div className="pointer-events-none absolute inset-0 nf-grid opacity-70" />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-5 sm:px-6">
        <header className="flex items-center justify-between border-b border-border/70 py-5">
          <Logo brand />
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
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground shadow-[0_0_24px_-6px_var(--primary)] transition hover:bg-primary/90"
            >
              Начать
              <ArrowRight className="size-3.5" />
            </Link>
          </nav>
        </header>

        <section className="grid flex-1 items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:py-20">
          <div>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/30 bg-primary/[0.07] px-3 py-1 text-xs font-medium text-accent-cyan">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent-cyan opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-accent-cyan" />
              </span>
              AI-native project operating system
            </div>

            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Канбан, который знает{" "}
              <span className="nf-brand-gradient">контекст всего проекта</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground">
              Задачи, код, документация и портфолио живут в едином связном
              графе. AI работает не с отдельной карточкой, а с подграфом
              проекта — и показывает доказательства.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-[0_0_28px_-8px_var(--primary)] transition hover:bg-primary/90"
              >
                Создать аккаунт
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-5 text-sm text-foreground/90 backdrop-blur transition hover:border-primary/40 hover:bg-muted/40 hover:text-foreground"
              >
                Открыть живое демо
                <ArrowUpRight className="size-4" />
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-2 gap-x-6 gap-y-5">
              {signals.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card/50">
                    <Icon className="size-4 text-accent-cyan" />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-[13px] font-medium text-foreground">
                      {label}
                    </dt>
                    <dd className="text-xs text-muted-foreground">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>

          {/* neural graph panel */}
          <div className="relative">
            <div className="relative overflow-hidden rounded-3xl border border-border bg-card/40 p-4 backdrop-blur-sm">
              <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[radial-gradient(circle,var(--accent-violet),transparent_68%)] opacity-25 blur-2xl" />
              <div className="flex items-center justify-between px-2 pb-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  context.graph
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-emerald/30 bg-accent-emerald/10 px-2 py-0.5 text-[10px] text-accent-emerald">
                  <span className="size-1.5 rounded-full bg-accent-emerald" />
                  live
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 px-1 pb-3">
                {[
                  { k: "14", l: "AI-прогонов" },
                  { k: "86%", l: "контекст" },
                  { k: "3", l: "риска" },
                ].map((s) => (
                  <div
                    key={s.l}
                    className="rounded-xl border border-border bg-background/40 px-3 py-2"
                  >
                    <div className="font-display text-lg font-semibold tabular-nums text-foreground">
                      {s.k}
                    </div>
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {s.l}
                    </div>
                  </div>
                ))}
              </div>
              <div className="relative aspect-[510/380] w-full">
                <NeuralHero />
              </div>
            </div>

            {/* floating task capsule */}
            <div className="nf-float absolute -bottom-4 -left-4 hidden w-60 rotate-[-2deg] rounded-2xl border border-border bg-card/90 p-3.5 shadow-xl shadow-black/10 backdrop-blur sm:block">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono text-accent-cyan">NF-35</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-violet/30 bg-accent-violet/10 px-2 py-0.5 text-accent-violet">
                  <span className="size-1.5 rounded-full bg-accent-violet" />
                  AI анализирует
                </span>
              </div>
              <p className="mt-2 text-[13px] font-medium text-foreground">
                Контекстная капсула спринта
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted/60">
                <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-accent-cyan to-accent-violet" />
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">
                6 узлов · 2 блокера · 1 ADR
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 border-t border-border/70 py-12 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ href, title, description, icon: Icon, accent }) => (
            <Link
              key={title}
              href={href}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card/40 p-5 transition hover:border-primary/30 hover:bg-card/70"
            >
              <div className="flex items-center justify-between gap-3">
                <Icon className={`size-4 ${accent}`} />
                <ArrowUpRight className="size-4 text-muted-foreground/60 transition group-hover:text-foreground" />
              </div>
              <h2 className="mt-4 font-display text-sm font-medium tracking-tight text-foreground">
                {title}
              </h2>
              <p className="mt-2 text-xs leading-6 text-muted-foreground">
                {description}
              </p>
            </Link>
          ))}
        </section>

        <section className="border-t border-border/70 py-12">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent-cyan">
            три шага
          </p>
          <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            От задачи — к доказанному результату
          </h2>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {pipeline.map((step) => (
              <div
                key={step.key}
                className="relative rounded-2xl border border-border bg-card/40 p-5"
              >
                <span className={`font-display text-2xl font-semibold ${step.accent}`}>
                  {step.key}
                </span>
                <h3 className="mt-3 text-sm font-medium text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="pb-14">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-card/50 p-7 sm:p-10">
            <div className="pointer-events-none absolute inset-0 nf-nebula opacity-30" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                  Готовы поднять свой граф контекста?
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
                  Заведите проект, свяжите репозиторий и посмотрите, как AI
                  собирает доказательства по вашему коду.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-[0_0_28px_-8px_var(--primary)] transition hover:bg-primary/90"
                >
                  Начать бесплатно
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/why"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 text-sm text-foreground transition hover:border-primary/40 hover:bg-muted/40"
                >
                  Чем мы отличаемся
                </Link>
              </div>
            </div>
          </div>
        </section>

        <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border/70 py-6 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <Logo brand compact />
            NodiFly · Next.js 15 · Supabase
          </span>
          <span className="flex items-center gap-4">
            <Link href="/why" className="transition hover:text-accent-cyan">
              Почему мы
            </Link>
            <Link href="/portfolio/demo" className="transition hover:text-accent-cyan">
              Демо-портфолио
            </Link>
          </span>
        </footer>
      </div>
    </main>
  );
}
