import { ArrowRight, ArrowUpRight, Check, GitBranch, LayoutGrid, Minus, Network, Sparkles } from "lucide-react";
import Link from "next/link";
import { ContextPreview } from "@/components/landing/context-preview";
import { HeroBackdrop } from "@/components/landing/hero-backdrop";
import { HeroWordmark } from "@/components/landing/hero-wordmark";
import { LandingNav } from "@/components/landing/landing-nav";
import { Reveal } from "@/components/landing/landing-reveal";
import { SiteBackdrop } from "@/components/site/site-backdrop";
import { SiteFooter } from "@/components/site/site-footer";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const features = [
  {
    href: "/graph", title: "Граф работ", icon: Network,
    description: "Задачи, документы, коммиты и портфолио — узлы одного графа со связями blocks / relates_to.",
  },
  {
    href: "/brain", title: "AI-диспетчер", icon: Sparkles,
    description: "Работает не с карточкой, а с подграфом проекта: разбор со ссылками на доказательства и guardrails, которые нельзя обойти.",
  },
  {
    href: "/integrations", title: "Git-интеграции", icon: GitBranch,
    description: "GitHub, GitLab и Gitea: коммиты и MR сами привязываются к задачам по ключу NF-123.",
  },
  {
    href: "/portfolio", title: "Portfolio Forge", icon: LayoutGrid,
    description: "Портфолио собирается из завершённых задач, коммитов и артефактов. Публикация в один клик.",
  },
];

const pipeline = [
  { key: "01", title: "Опишите идею", text: "Одной фразой своими словами. Без канбана, графов и технических терминов." },
  { key: "02", title: "Диспетчеры соберут", text: "Стадии, задачи, связи и AI-помощники появляются автоматически и синхронно." },
  { key: "03", title: "Работайте и доказывайте", text: "Ведите работу на доске и в графе, а результат собирается в портфолио." },
];

const dispatchers = [
  ["блокеров", "Что мешает задаче"],
  ["контекста", "Какие данные важны"],
  ["приёмки", "Что ещё проверить"],
  ["декомпозиции", "Что разбить на шаги"],
  ["связей", "Где нет связи"],
  ["рисков", "Что срывает сроки"],
  ["релиза", "Что готово к выпуску"],
];

const container = "mx-auto max-w-6xl px-5 sm:px-6";
const heading = "text-balance font-display text-3xl font-medium tracking-tight sm:text-4xl";
const eyebrow = "nf-eyebrow mb-3";
const primary = cn(
  buttonVariants({ size: "lg" }),
  "h-11 rounded-lg px-4 text-sm font-medium",
);
const secondary = cn(
  buttonVariants({ variant: "outline", size: "lg" }),
  "h-11 rounded-lg px-4 text-sm font-medium",
);

export default function Home() {
  return (
    <div className="nf-shell nf-landing">
      <SiteBackdrop className="opacity-70" />
      <LandingNav />
      <main className="relative">
        <section id="product" className="relative isolate scroll-mt-16">
          <HeroBackdrop />
          <div className={`${container} grid grid-cols-1 items-center gap-12 py-20 sm:py-28 lg:grid-cols-2 lg:gap-8`}>
          <div>
            <p className="inline-flex items-center rounded-md border border-border bg-surface-2 px-3 py-1.5 font-mono text-[11px] font-medium text-muted-foreground">
              <span className="mr-2 size-1.5 rounded-full bg-hero-cyan-b" />
              AI-native project operating system
            </p>
            <HeroWordmark />
            <h1 className="nf-hero-title mt-2 font-display text-4xl leading-[1.08] font-medium tracking-tight text-balance text-foreground sm:text-5xl lg:text-6xl">
              Опишите идею —{" "}
              <span className="relative block w-fit">
                <span className="nf-hero-accent">получите готовый проект</span>
                <span aria-hidden className="nf-hero-underline" />
              </span>
            </h1>
            <p className="mt-6 max-w-xl leading-7 text-muted-foreground">
              NodiFly — универсальный разворачиватель проектов. Начните с идеи или репозитория и получите рабочее пространство с задачами, связями и AI-диспетчерами.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/onboarding" className={primary}>Описать идею за 30 секунд <ArrowRight aria-hidden size={16} /></Link>
              <Link href="/dashboard" className={secondary}>Открыть живое демо <ArrowUpRight aria-hidden size={16} /></Link>
              <Link href="/import" className={secondary}>Импорт проекта <ArrowRight aria-hidden size={16} /></Link>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-3 gap-y-2 text-xs text-muted-foreground">
              {["Без канбана и терминов", "Доска = граф", "Guardrails", "Git-автолинк NF-123"].map((item) => (
                <li key={item} className="flex items-center gap-3 before:content-['·'] first:before:hidden">{item}</li>
              ))}
            </ul>
          </div>
          <ContextPreview />
          </div>
        </section>

        <div className="overflow-x-auto border-y border-border bg-card">
          <ul className="mx-auto flex w-max items-center px-2 py-5 tabular-nums">
            <li className="flex items-center gap-3 px-6 text-sm lg:px-10">
              <span className="font-display text-3xl font-medium text-foreground">1</span>
              <span className="inline-flex items-center gap-1">фраза<ArrowRight aria-hidden className="size-3.5" />весь проект</span>
            </li>
            {[["5", "стадий"], ["7", "AI-диспетчеров"], ["0", "ручной настройки"]].map(([value, label]) => (
              <li key={value} className="flex items-center gap-3 border-l border-border px-6 text-sm lg:px-10">
                <span className="font-display text-3xl font-medium tabular-nums text-foreground">{value}</span> {label}
              </li>
            ))}
          </ul>
        </div>

        <div className={container}>
          <section className="py-20 sm:py-28">
            <Reveal>
              <p className={eyebrow}>Почему это работает</p>
              <h2 className={`${heading} max-w-2xl`}>Раньше — часы настройки. Теперь — одно предложение.</h2>
            </Reveal>
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              <Reveal className="rounded-xl border border-border bg-surface-2 p-6 text-muted-foreground sm:p-8">
                <h3 className="text-xl font-medium">Обычный трекер:</h3>
                <ul className="mt-5 space-y-3 text-sm">
                  {["Пустая доска", "Ручные задачи и связи", "Никто не знает, что блокирует", "Статус приходится спрашивать"].map((item) => (
                    <li key={item} className="flex items-center gap-3"><Minus aria-hidden size={16} />{item}</li>
                  ))}
                </ul>
              </Reveal>
              <Reveal delay={100} className="nf-elevation rounded-xl bg-card p-6 sm:p-8">
                <h3 className="text-xl font-medium text-foreground">С NodiFly:</h3>
                <ul className="mt-5 space-y-3 text-sm">
                  {["Доска и граф уже собраны", "Связи и блокеры расставлены", "AI объясняет и подсказывает", "Прогресс собран из коммитов"].map((item) => (
                    <li key={item} className="flex items-center gap-3"><Check aria-hidden className="text-accent-emerald" size={16} />{item}</li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </section>

          <section id="features" className="scroll-mt-16 border-t border-border py-20 sm:py-28">
            <h2 className={heading}>Возможности</h2>
            <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
              {features.map(({ href, title, description, icon: Icon }, index) => (
                <Reveal key={href} delay={index * 100} className={index === 0 ? "md:col-span-3" : undefined}>
                  <Link href={href} className="nf-feature relative block h-full rounded-xl border border-border bg-card p-6">
                    {index === 0 && (
                      <svg aria-hidden viewBox="0 0 320 150" className="absolute top-1/2 right-8 hidden w-1/3 -translate-y-1/2 text-muted-foreground/40 md:block">
                        <path d="M24 65L104 26L169 87L278 40M24 65L108 126L169 87L261 122L278 40" fill="none" stroke="currentColor" strokeOpacity="0.6" />
                        {[[24, 65], [104, 26], [108, 126], [278, 40], [261, 122], [169, 87]].map(([x, y]) => (
                          <circle key={x} cx={x} cy={y} r={x === 169 ? 12 : 6} fill={x === 169 ? "var(--accent-ink)" : "currentColor"} stroke="currentColor" strokeOpacity="0.15" strokeWidth="10" />
                        ))}
                      </svg>
                    )}
                    <div className="flex items-center justify-between">
                      <Icon aria-hidden className="size-6 text-foreground" />
                      <ArrowUpRight aria-hidden className="size-4 text-muted-foreground" />
                    </div>
                    <h3 className="mt-6 text-xl font-medium">{title}</h3>
                    <p className={`mt-2 text-sm leading-6 text-muted-foreground ${index === 0 ? "md:max-w-[55%]" : ""}`}>{description}</p>
                  </Link>
                </Reveal>
              ))}
            </div>
          </section>

          <section id="how" className="scroll-mt-16 border-t border-border py-20 sm:py-28">
            <h2 className={heading}>Как это работает</h2>
            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {pipeline.map((step, index) => (
                <Reveal key={step.key} delay={index * 100}>
                  <div className="flex items-center gap-3 font-mono text-2xl text-muted-foreground">
                    {step.key}<span className="nf-hairline-divider flex-1" />
                    {index < pipeline.length - 1 && <ArrowRight aria-hidden className="hidden size-4 md:block" />}
                  </div>
                  <h3 className="mt-4 text-xl font-medium">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p>
                </Reveal>
              ))}
            </div>
          </section>

          <section className="border-t border-border py-20 sm:py-28">
            <Reveal>
              <p className={eyebrow}>AI-диспетчеры</p>
              <h2 className={heading}>Семь помощников, которые следят за проектом</h2>
              <dl className="mt-8 flex flex-wrap gap-2">
                {dispatchers.map(([name, detail]) => (
                  <div key={name} className="grow rounded-lg border border-border bg-card px-2 py-3 text-center">
                    <dt className="text-sm font-medium first-letter:uppercase"><span className="sr-only">Диспетчер </span>{name}</dt>
                    <dd className="mt-1 text-[11px] text-muted-foreground">{detail}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/brain" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-accent-ink hover:underline">Как это устроено <ArrowRight aria-hidden size={16} /></Link>
            </Reveal>
          </section>

          <section className="relative isolate mb-20 overflow-hidden rounded-xl border border-border bg-card px-6 py-20 text-center sm:mb-28 sm:py-28">
            <div aria-hidden className="nf-blueprint absolute inset-0 opacity-[0.05]" />
            <Reveal>
              <h2 className={heading}>Готовы превратить идею в проект?</h2>
              <p className="mx-auto mt-4 max-w-xl leading-7 text-muted-foreground">Опишите, что хотите сделать — NodiFly соберёт доску, граф и диспетчеров за вас.</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/onboarding" className={primary}>Описать идею <ArrowRight aria-hidden size={16} /></Link>
                <Link href="/why" className={secondary}>Чем мы отличаемся</Link>
              </div>
            </Reveal>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
