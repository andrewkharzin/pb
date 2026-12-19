import type { Metadata } from "next";
import { ArrowLeft, ArrowUpRight, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { SiteShell } from "@/components/site/site-shell";
import { Button } from "@/components/ui/button";
import { demoPortfolios, type PortfolioAccent } from "@/lib/demo/portfolios";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Демо-портфолио",
  description:
    "Четыре демонстрационных портфолио, собранных из доказательств NodiFly: продуктовый инженер, продуктовый дизайнер, AI-инженер и frontend-инженер.",
};

const neutralAccent = {
  text: "text-foreground",
  chip: "border-border bg-surface-2 text-muted-foreground",
  solid: "bg-primary text-primary-foreground group-hover:bg-primary-hover",
};

const accentStyles: Record<
  PortfolioAccent,
  { text: string; chip: string; solid: string }
> = {
  cyan: neutralAccent,
  violet: neutralAccent,
  emerald: neutralAccent,
  amber: neutralAccent,
};

export default function DemoPortfolioGalleryPage() {
  return (
    <SiteShell active="/portfolio/demo">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        К содержанию
      </a>

      <div id="content">
        <section className="relative border-b border-border">
          <div className="nf-container py-14 sm:py-20">
            <p className="nf-eyebrow">Демо-галерея · 4 портфолио</p>
            <h1 className="mt-4 max-w-4xl text-balance font-display text-4xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Портфолио, которые можно прочитать за минуту.
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Четыре самостоятельные публичные страницы для разных ролей.
              В каждой — изометрические экраны продуктов, кейсы с задачей,
              решением и измеримым результатом, а также доказательства из графа
              NodiFly.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <Sparkles className="size-4 text-muted-foreground" />
                Работают в светлой и тёмной теме
              </span>
              <span className="text-border">/</span>
              <span>Каждый блок можно сверить с исходным узлом</span>
            </div>
            <div className="mt-8">
              <Button asChild variant="secondary">
                <Link href="/portfolio">
                  <ArrowLeft />
                  Portfolio Forge
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section
          aria-label="Список демо-портфолио"
          className="nf-container py-14 sm:py-20"
        >
          <div className="grid gap-6 lg:grid-cols-2">
            {demoPortfolios.map((portfolio, index) => {
              const a = accentStyles[portfolio.accent];
              return (
                <Link
                  key={portfolio.slug}
                  href={`/portfolio/demo/${portfolio.slug}`}
                  className="nf-card-interactive group flex flex-col overflow-hidden rounded-xl border border-border bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="p-2.5 pb-0 sm:p-3 sm:pb-0">
                    <div className="overflow-hidden rounded-xl border border-border bg-muted">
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
                          "inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium",
                          a.chip,
                        )}
                      >
                        {portfolio.role}
                      </span>
                      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                        {String(index + 1).padStart(2, "0")} / 04
                      </span>
                    </div>

                    <h2 className="mt-4 font-display text-2xl font-medium leading-tight tracking-tight text-foreground">
                      {portfolio.name}
                    </h2>
                    <p className="mt-2.5 text-[15px] leading-7 text-muted-foreground">
                      {portfolio.headline}
                    </p>

                    <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border pt-5">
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
                              "text-xl font-medium tracking-tight tabular-nums",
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
                          "inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors",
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

          <aside className="relative mt-12 flex flex-col gap-4 overflow-hidden rounded-xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="relative">
              <h2 className="font-display text-lg font-medium tracking-tight text-foreground">
                Хотите собрать такое же из своих доказательств?
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-6 text-muted-foreground">
                Portfolio Forge собирает страницу из завершённых задач,
                коммитов и документов, а вы проверяете каждый тезис по графу.
              </p>
            </div>
            <Button asChild variant="outline" className="relative h-11 shrink-0 rounded-lg px-5">
              <Link href="/portfolio">
                Открыть Portfolio Forge
                <ArrowUpRight className="size-4 text-muted-foreground" />
              </Link>
            </Button>
          </aside>
        </section>
      </div>
    </SiteShell>
  );
}
