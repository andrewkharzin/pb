import type { Metadata } from "next";
import { ArrowLeft, ArrowUpRight, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { demoPortfolios, type PortfolioAccent } from "@/lib/demo/portfolios";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Демо-портфолио — Project Brain",
  description:
    "Четыре демонстрационных портфолио, собранных из доказательств Project Brain: продуктовый инженер, продуктовый дизайнер, AI-инженер и frontend-инженер.",
};

const accentStyles: Record<
  PortfolioAccent,
  { text: string; chip: string; solid: string; ring: string }
> = {
  cyan: {
    text: "text-cyan-700 dark:text-cyan-300",
    chip: "border-cyan-600/20 bg-cyan-500/[0.07] text-cyan-800 dark:border-cyan-300/20 dark:bg-cyan-400/10 dark:text-cyan-200",
    solid:
      "bg-cyan-600 text-white group-hover:bg-cyan-700 dark:bg-cyan-400 dark:text-slate-950 dark:group-hover:bg-cyan-300",
    ring: "hover:border-cyan-600/30 dark:hover:border-cyan-300/30",
  },
  violet: {
    text: "text-violet-700 dark:text-violet-300",
    chip: "border-violet-600/20 bg-violet-500/[0.07] text-violet-800 dark:border-violet-300/20 dark:bg-violet-400/10 dark:text-violet-200",
    solid:
      "bg-violet-600 text-white group-hover:bg-violet-700 dark:bg-violet-400 dark:text-slate-950 dark:group-hover:bg-violet-300",
    ring: "hover:border-violet-600/30 dark:hover:border-violet-300/30",
  },
  emerald: {
    text: "text-emerald-700 dark:text-emerald-300",
    chip: "border-emerald-600/20 bg-emerald-500/[0.07] text-emerald-800 dark:border-emerald-300/20 dark:bg-emerald-400/10 dark:text-emerald-200",
    solid:
      "bg-emerald-600 text-white group-hover:bg-emerald-700 dark:bg-emerald-400 dark:text-slate-950 dark:group-hover:bg-emerald-300",
    ring: "hover:border-emerald-600/30 dark:hover:border-emerald-300/30",
  },
  amber: {
    text: "text-amber-700 dark:text-amber-300",
    chip: "border-amber-600/25 bg-amber-500/[0.08] text-amber-800 dark:border-amber-300/20 dark:bg-amber-400/10 dark:text-amber-200",
    solid:
      "bg-amber-600 text-white group-hover:bg-amber-700 dark:bg-amber-400 dark:text-slate-950 dark:group-hover:bg-amber-300",
    ring: "hover:border-amber-600/30 dark:hover:border-amber-300/30",
  },
};

export default function DemoPortfolioGalleryPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        К содержанию
      </a>

      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 supports-[backdrop-filter]:bg-background/70 supports-[backdrop-filter]:backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
              PB
            </span>
            <span className="truncate text-sm font-semibold text-foreground">
              Project Brain
            </span>
          </Link>

          <nav
            aria-label="Навигация по демо"
            className="hidden items-center gap-7 text-sm text-muted-foreground md:flex"
          >
            <Link href="/portfolio" className="transition hover:text-foreground">
              Portfolio Forge
            </Link>
            <Link
              href="/portfolio/demo"
              className="font-medium text-foreground"
              aria-current="page"
            >
              Демо-портфолио
            </Link>
            <Link href="/why" className="transition hover:text-foreground">
              Почему Project Brain
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/portfolio"
              className="hidden h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-xs font-medium text-muted-foreground transition hover:bg-muted/50 hover:text-foreground sm:inline-flex"
            >
              <ArrowLeft className="size-3.5" />
              Portfolio Forge
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="content">
        <section className="relative overflow-hidden border-b border-border/60">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:64px_64px] opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_76%)]"
          />
          <div className="relative mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20 lg:py-24">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-cyan-700 dark:text-cyan-300">
              Демо-галерея · 4 портфолио
            </p>
            <h1 className="mt-4 max-w-4xl text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-foreground sm:text-5xl lg:text-6xl">
              Портфолио, которые можно прочитать за минуту.
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-base leading-7 text-foreground/75 sm:text-lg sm:leading-8">
              Четыре самостоятельные публичные страницы для разных ролей.
              В каждой — изометрические экраны продуктов, кейсы с задачей,
              решением и измеримым результатом, а также доказательства из графа
              Project Brain.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <Sparkles className="size-4 text-cyan-600 dark:text-cyan-300" />
                Работают в светлой и тёмной теме
              </span>
              <span className="text-border">/</span>
              <span>Каждый блок можно сверить с исходным узлом</span>
            </div>
          </div>
        </section>

        <section
          aria-label="Список демо-портфолио"
          className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20"
        >
          <div className="grid gap-6 lg:grid-cols-2">
            {demoPortfolios.map((portfolio, index) => {
              const a = accentStyles[portfolio.accent];
              return (
                <Link
                  key={portfolio.slug}
                  href={`/portfolio/demo/${portfolio.slug}`}
                  className={cn(
                    "group flex flex-col overflow-hidden rounded-[28px] border border-border/70 bg-card/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    a.ring,
                  )}
                >
                  <div className="p-2.5 pb-0 sm:p-3 sm:pb-0">
                    <div className="overflow-hidden rounded-[20px] border border-border/60 bg-[#eaf1f8]">
                      <Image
                        src={portfolio.heroImage}
                        alt={portfolio.heroAlt}
                        width={1200}
                        height={800}
                        unoptimized
                        className="h-auto w-full transition duration-500 ease-out group-hover:scale-[1.015]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-6 sm:p-7">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium",
                          a.chip,
                        )}
                      >
                        {portfolio.role}
                      </span>
                      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                        {String(index + 1).padStart(2, "0")} / 04
                      </span>
                    </div>

                    <h2 className="mt-4 text-2xl font-semibold leading-tight tracking-[-0.025em] text-foreground">
                      {portfolio.name}
                    </h2>
                    <p className="mt-2.5 text-[15px] leading-7 text-foreground/75">
                      {portfolio.headline}
                    </p>

                    <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border/70 pt-5">
                      {portfolio.stats.slice(0, 2).map((stat) => (
                        <div
                          key={stat.label}
                          className="flex flex-col-reverse gap-0.5"
                        >
                          <dt className="text-xs leading-5 text-muted-foreground">
                            {stat.label}
                          </dt>
                          <dd
                            className={cn(
                              "text-xl font-semibold tracking-tight tabular-nums",
                              a.text,
                            )}
                          >
                            {stat.value}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    <div className="mt-7 flex items-center justify-between gap-4 pt-1">
                      <span
                        className={cn(
                          "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
                          a.solid,
                        )}
                      >
                        Открыть портфолио
                        <ArrowUpRight className="size-4" />
                      </span>
                      <span className="hidden text-right text-xs leading-5 text-muted-foreground sm:block">
                        {portfolio.cases.length} кейса
                        <br />
                        {portfolio.availability}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          <aside className="mt-12 flex flex-col gap-4 rounded-3xl border border-border/70 bg-muted/30 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">
                Хотите собрать такое же из своих доказательств?
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-6 text-muted-foreground">
                Portfolio Forge собирает страницу из завершённых задач,
                коммитов и документов, а вы проверяете каждый тезис по графу.
              </p>
            </div>
            <Link
              href="/portfolio"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition hover:bg-muted/60"
            >
              Открыть Portfolio Forge
              <ArrowUpRight className="size-4 text-muted-foreground" />
            </Link>
          </aside>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-7 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© 2026 Project Brain. Демонстрационные портфолио.</p>
          <nav
            aria-label="Навигация в подвале"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            <Link href="/" className="transition hover:text-foreground">
              Project Brain
            </Link>
            <Link
              href="/portfolio"
              className="transition hover:text-foreground"
            >
              Portfolio Forge
            </Link>
            <Link href="/why" className="transition hover:text-foreground">
              Возможности
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
