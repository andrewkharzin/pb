import {
  ArrowDown,
  ArrowUpRight,
  Mail,
  MapPin,
  Menu,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import { DeviceShot, ProductShot } from "./product-shot";
import { shotKind } from "@/lib/demo/shot-kind";
import Link from "next/link";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import type { DemoPortfolio, PortfolioAccent } from "@/lib/demo/portfolio-types";
import { cn } from "@/lib/utils";

const accentStyles: Record<
  PortfolioAccent,
  {
    text: string;
    solid: string;
    soft: string;
    border: string;
    chip: string;
    dot: string;
  }
> = {
  cyan: {
    text: "text-accent-cyan",
    solid:
      "bg-accent-cyan text-background hover:opacity-90",
    soft: "bg-accent-cyan/[0.06]",
    border: "border-accent-cyan/20",
    chip: "border-accent-cyan/20 bg-accent-cyan/[0.07] text-accent-cyan",
    dot: "bg-accent-cyan",
  },
  violet: {
    text: "text-accent-violet",
    solid:
      "bg-accent-violet text-background hover:opacity-90",
    soft: "bg-accent-violet/[0.06]",
    border: "border-accent-violet/20",
    chip: "border-accent-violet/20 bg-accent-violet/[0.07] text-accent-violet",
    dot: "bg-accent-violet",
  },
  emerald: {
    text: "text-accent-emerald",
    solid:
      "bg-accent-emerald text-background hover:opacity-90",
    soft: "bg-accent-emerald/[0.06]",
    border: "border-accent-emerald/20",
    chip: "border-accent-emerald/20 bg-accent-emerald/[0.07] text-accent-emerald",
    dot: "bg-accent-emerald",
  },
  amber: {
    text: "text-accent-amber",
    solid:
      "bg-accent-amber text-background hover:opacity-90",
    soft: "bg-accent-amber/[0.07]",
    border: "border-accent-amber/25",
    chip: "border-accent-amber/25 bg-accent-amber/[0.08] text-accent-amber",
    dot: "bg-accent-amber",
  },
};

export function DemoPortfolioPage({
  portfolio,
}: {
  portfolio: DemoPortfolio;
}) {
  const a = accentStyles[portfolio.accent];
  const caseCovers = `portfolio / ${portfolio.initials}`;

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
            href="/portfolio/demo"
            className="group flex min-w-0 items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold",
                a.solid,
              )}
            >
              {portfolio.initials}
            </span>
            <span className="hidden min-w-0 leading-tight sm:block">
              <span className="block truncate text-sm font-semibold text-foreground">
                {portfolio.name}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {portfolio.role}
              </span>
            </span>
          </Link>

          <nav
            aria-label="Разделы портфолио"
            className="hidden items-center gap-7 text-sm text-muted-foreground md:flex"
          >
            <a href="#cases" className="transition hover:text-foreground">
              Кейсы
            </a>
            <a href="#about" className="transition hover:text-foreground">
              Опыт
            </a>
            <a href="#stack" className="transition hover:text-foreground">
              Стек
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/portfolio/demo"
              className="hidden h-9 items-center rounded-full border border-border px-3.5 text-xs font-medium text-muted-foreground transition hover:bg-muted/50 hover:text-foreground lg:inline-flex"
            >
              Все демо
            </Link>
            <div className="hidden md:block"><ThemeToggle /></div>
            <Sheet>
              <SheetTrigger asChild>
                <button type="button" aria-label="Открыть меню" className="grid size-9 place-items-center rounded-full border border-border md:hidden">
                  <Menu className="size-4" />
                </button>
              </SheetTrigger>
              <SheetContent aria-describedby={undefined}>
                <SheetHeader><SheetTitle>Разделы портфолио</SheetTitle></SheetHeader>
                <nav className="grid gap-1 px-4">
                  <SheetClose asChild><a className="py-3" href="#cases">Кейсы</a></SheetClose>
                  <SheetClose asChild><a className="py-3" href="#about">Опыт</a></SheetClose>
                  <SheetClose asChild><a className="py-3" href="#stack">Стек</a></SheetClose>
                  <SheetClose asChild><Link className="py-3" href="/portfolio/demo">Все демо</Link></SheetClose>
                  <div className="mt-2"><ThemeToggle /></div>
                </nav>
              </SheetContent>
            </Sheet>
            <a
              href={`mailto:${portfolio.email}`}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors",
                a.solid,
              )}
            >
              Написать
              <ArrowUpRight className="size-3.5" />
            </a>
          </div>
        </div>
      </header>

      <main id="content">
        <section className="relative overflow-hidden border-b border-border/60">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:64px_64px] opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_76%)]"
          />
          <div className="relative mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-2 lg:py-24">
            <div className="min-w-0 lg:col-span-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1.5 text-xs font-medium text-muted-foreground">
                <span className={cn("size-2 rounded-full", a.dot)} />
                {portfolio.availability}
              </div>

              <h1 className="mt-6 max-w-[18ch] text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-foreground sm:text-5xl lg:text-6xl">
                {portfolio.headline}
              </h1>

              <p className="mt-6 max-w-xl text-pretty text-base leading-7 text-foreground/75 sm:text-lg sm:leading-8">
                {portfolio.intro}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#cases"
                  className={cn(
                    "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors",
                    a.solid,
                  )}
                >
                  Смотреть кейсы
                  <ArrowDown className="size-4" />
                </a>
                <a
                  href={`mailto:${portfolio.email}`}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card/70 px-5 text-sm font-medium text-foreground transition hover:bg-muted/60"
                >
                  <Mail className="size-4 text-muted-foreground" />
                  Обсудить проект
                </a>
              </div>

              <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-border/80 pt-7 sm:grid-cols-4">
                {portfolio.stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="flex flex-col-reverse gap-1"
                  >
                    <dt className="text-xs leading-5 text-muted-foreground">
                      {stat.label}
                    </dt>
                    <dd className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <figure className="relative min-w-0">
              <div
                className={cn(
                  "rounded-[32px] border bg-card/70 p-2.5 shadow-[0_30px_70px_-52px_color-mix(in_oklab,var(--foreground)_35%,transparent)] sm:p-3",
                  a.border,
                )}
              >
                <div className="overflow-hidden rounded-[24px] border border-border/60 bg-muted">
                  <Image
                    src={portfolio.heroImage}
                    alt={portfolio.heroAlt}
                    width={1200}
                    height={800}
                    priority
                    unoptimized
                    className="h-auto w-full"
                  />
                </div>
              </div>
              <figcaption className="mt-3 flex items-center justify-between gap-3 px-1 text-xs text-muted-foreground">
                <span>{portfolio.heroCaption}</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em]">
                  {caseCovers}
                </span>
              </figcaption>
            </figure>
            <figure className="min-w-0">
              <div className={cn("rounded-[32px] border bg-card/70 p-2.5 sm:p-3", a.border)}>
                <DeviceShot device="laptop" kind={shotKind(portfolio.slug)} accent={portfolio.accent} className="rounded-[24px] border border-border/60" />
              </div>
              <figcaption className="mt-3 px-1 text-xs text-muted-foreground">Реальный интерфейс · сгенерирован из кода</figcaption>
            </figure>
          </div>
        </section>

        <section
          id="stack"
          aria-label="Навыки и инструменты"
          className="border-b border-border/60 bg-muted/25"
        >
          <div className="mx-auto grid max-w-6xl gap-7 px-5 py-8 sm:grid-cols-3 sm:px-8 sm:py-10">
            {portfolio.skillGroups.map((group) => (
              <div key={group.label}>
                <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  {group.label}
                </h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="rounded-full border border-border bg-background/75 px-3 py-1 text-[13px] leading-5 text-foreground/85"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section
          id="cases"
          className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 sm:px-8 sm:py-24"
        >
          <div className="max-w-3xl">
            <p
              className={cn(
                "font-mono text-[11px] font-medium uppercase tracking-[0.2em]",
                a.text,
              )}
            >
              01 — Избранные кейсы
            </p>
            <h2 className="mt-3 text-balance text-3xl font-semibold tracking-[-0.03em] text-foreground sm:text-5xl">
              Работы, где важен результат.
            </h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Задача, решение и измеримый итог. Внизу каждого кейса —
              доказательства из NodiFly, по которым можно проверить
              каждый тезис.
            </p>
          </div>

          <div className="mt-12 space-y-16 sm:mt-16 sm:space-y-24">
            {portfolio.cases.map((item, index) => {
              const reversed = index % 2 === 1;
              return (
                <article
                  key={item.slug}
                  className="border-t border-border/70 pt-10 first:border-t-0 first:pt-0"
                >
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                    <span
                      className={cn(
                        "font-mono text-[11px] font-semibold uppercase tracking-[0.16em]",
                        a.text,
                      )}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span>{item.year}</span>
                    <span className="text-border">/</span>
                    <span>{item.role}</span>
                  </div>

                  <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
                    <figure
                      className={cn(
                        "min-w-0 lg:col-span-7",
                        reversed && "lg:order-2",
                      )}
                    >
                      <div className="overflow-hidden rounded-[28px] border border-border/70 bg-card p-2.5 shadow-[0_24px_60px_-50px_color-mix(in_oklab,var(--foreground)_35%,transparent)]">
                        <div className="overflow-hidden rounded-[20px] border border-border/60 bg-muted">
                          <Image
                            src={item.image}
                            alt={item.imageAlt}
                            width={1200}
                            height={800}
                            unoptimized
                            className="h-auto w-full"
                          />
                        </div>
                      </div>
                      <p className="mt-3 px-1 text-xs text-muted-foreground">
                        {item.title} · изометрическое превью интерфейса
                      </p>
                      <ProductShot kind={shotKind(portfolio.slug, item.image)} accent={portfolio.accent} className="mt-6 rounded-2xl border border-border" />
                      <figcaption className="mt-3 px-1 text-xs text-muted-foreground">Реальный интерфейс · сгенерирован из кода</figcaption>
                    </figure>

                    <div className={cn("lg:col-span-5", reversed && "lg:order-1")}>
                      <h3 className="text-balance text-2xl font-semibold leading-tight tracking-[-0.025em] text-foreground sm:text-3xl">
                        {item.title}
                      </h3>
                      <p className="mt-4 text-[15px] leading-7 text-foreground/75 sm:text-base sm:leading-8">
                        {item.summary}
                      </p>

                      <dl className="mt-7 grid grid-cols-3 gap-3 border-y border-border/70 py-5">
                        {item.metrics.map((metric) => (
                          <div key={metric.label} className="min-w-0">
                            <dd
                              className={cn(
                                "text-lg font-semibold tracking-tight tabular-nums sm:text-xl",
                                a.text,
                              )}
                            >
                              {metric.value}
                            </dd>
                            <dt className="mt-1 text-[11px] leading-4 text-muted-foreground sm:text-xs sm:leading-5">
                              {metric.label}
                            </dt>
                          </div>
                        ))}
                      </dl>

                      <dl className="mt-6 space-y-5">
                        {[
                          ["Задача", item.problem],
                          ["Решение", item.solution],
                          ["Результат", item.result],
                        ].map(([label, body]) => (
                          <div key={label}>
                            <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                              {label}
                            </dt>
                            <dd className="mt-1.5 text-[15px] leading-7 text-foreground/80">
                              {body}
                            </dd>
                          </div>
                        ))}
                      </dl>

                      <ul
                        aria-label="Стек кейса"
                        className="mt-6 flex flex-wrap gap-1.5"
                      >
                        {item.stack.map((tech) => (
                          <li
                            key={tech}
                            className="rounded-full border border-border bg-muted/40 px-2.5 py-1 text-xs text-muted-foreground"
                          >
                            {tech}
                          </li>
                        ))}
                      </ul>

                      <div className="mt-6 border-t border-border/60 pt-5">
                        <p className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          <ShieldCheck className="size-3.5" />
                          Доказательства в графе
                        </p>
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {item.evidence.map((proof) => (
                            <li
                              key={proof.key}
                              className="inline-flex items-center gap-2 rounded-lg border border-border/70 bg-background px-2.5 py-1.5 text-xs"
                            >
                              <span
                                className={cn(
                                  "font-mono text-[11px] font-semibold",
                                  a.text,
                                )}
                              >
                                {proof.key}
                              </span>
                              <span className="text-muted-foreground">
                                {proof.label}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-16 border-t border-border/70 pt-10 sm:mt-20">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h3 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
                Ещё проекты
              </h3>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                кратко
              </span>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {portfolio.moreProjects.map((project) => (
                <article
                  key={project.title}
                  className="rounded-2xl border border-border/70 bg-card/60 p-5 transition-colors hover:border-foreground/15 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                    <h4 className="text-base font-semibold text-foreground">
                      {project.title}
                    </h4>
                    <span className="text-xs text-muted-foreground">
                      {project.meta}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-6 text-muted-foreground">
                    {project.summary}
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-1.5">
                    {project.stack.map((tech) => (
                      <li
                        key={tech}
                        className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] text-muted-foreground"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="about"
          className="scroll-mt-20 border-y border-border/60 bg-muted/25"
        >
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <p
                  className={cn(
                    "font-mono text-[11px] font-medium uppercase tracking-[0.2em]",
                    a.text,
                  )}
                >
                  02 — О подходе
                </p>
                <h2 className="mt-3 text-balance text-3xl font-semibold tracking-[-0.03em] text-foreground sm:text-4xl">
                  Как я работаю
                </h2>
                <p className="mt-5 text-pretty text-base leading-8 text-foreground/75 sm:text-[17px]">
                  {portfolio.about}
                </p>
                <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3.5 py-1.5 text-xs text-muted-foreground">
                  <MapPin className="size-3.5" />
                  {portfolio.location}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
                  {portfolio.principles.map((principle, index) => (
                    <div key={principle.title}>
                      <span
                        className={cn(
                          "font-mono text-[11px] font-semibold tabular-nums",
                          a.text,
                        )}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <h3 className="mt-2 text-base font-semibold text-foreground">
                        {principle.title}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground sm:leading-7">
                        {principle.text}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-12 border-t border-border/70 pt-8">
                  <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Опыт
                  </h3>
                  <ol className="mt-5 divide-y divide-border/70">
                    {portfolio.experience.map((job) => (
                      <li
                        key={`${job.period}-${job.role}`}
                        className="grid gap-1.5 py-5 first:pt-0 last:pb-0 sm:grid-cols-[132px_1fr] sm:gap-6"
                      >
                        <span className="font-mono text-xs leading-6 text-muted-foreground">
                          {job.period}
                        </span>
                        <div>
                          <p className="text-[15px] font-semibold text-foreground">
                            {job.role}
                          </p>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {job.company}
                          </p>
                          <p className="mt-2 text-sm leading-6 text-muted-foreground">
                            {job.note}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="contact"
          className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 sm:px-8 sm:py-24"
        >
          <div
            className={cn(
              "relative overflow-hidden rounded-[32px] border p-7 sm:p-12 lg:p-14",
              a.border,
              a.soft,
            )}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-24 -right-16 size-64 rotate-45 rounded-[32px] border border-foreground/10"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-16 -right-8 size-64 rotate-45 rounded-[32px] border border-foreground/10"
            />
            <p
              className={cn(
                "relative font-mono text-[11px] font-medium uppercase tracking-[0.2em]",
                a.text,
              )}
            >
              03 — Контакт
            </p>
            <h2 className="relative mt-3 max-w-3xl text-balance text-3xl font-semibold tracking-[-0.03em] text-foreground sm:text-5xl">
              Расскажите, что нужно запустить.
            </h2>
            <p className="relative mt-5 max-w-2xl text-base leading-7 text-foreground/75 sm:text-lg sm:leading-8">
              {portfolio.contactNote}
            </p>
            <div className="relative mt-8 flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${portfolio.email}`}
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors",
                  a.solid,
                )}
              >
                <Mail className="size-4" />
                {portfolio.email}
              </a>
              <span className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-background/70 px-4 text-sm text-muted-foreground">
                <MapPin className="size-4" />
                {portfolio.location}
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-7 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>
            © 2026 {portfolio.name}. Демо-портфолио NodiFly.
          </p>
          <nav
            aria-label="Навигация в подвале"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            <Link
              href="/portfolio/demo"
              className="transition hover:text-foreground"
            >
              Все демо-портфолио
            </Link>
            <Link
              href="/portfolio"
              className="transition hover:text-foreground"
            >
              Portfolio Forge
            </Link>
            <Link href="/" className="transition hover:text-foreground">
              NodiFly
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
