"use client";

import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  GitCommitHorizontal,
  Globe,
  Layers,
  Loader2,
  Lock,
  Palette,
  Rocket,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { demoPortfolio } from "@/lib/demo/data";
import { cn } from "@/lib/utils";

type ThemeKey = "midnight" | "paper" | "terminal";

// Portfolio preview themes (content, not chrome)
const themes: Record<
  ThemeKey,
  {
    label: string;
    swatch: string;
    page: string;
    card: string;
    chip: string;
    muted: string;
    title: string;
    accentText: string;
    accentBg: string;
    divider: string;
  }
> = {
  midnight: {
    swatch: "from-[#0b1628] to-[#1a0f2e]",
    label: "Midnight",
    page: "bg-[#070c16] text-slate-100",
    card: "border-white/10 bg-white/[0.03]",
    chip: "border-white/10 bg-white/[0.04] text-slate-300",
    muted: "text-slate-400",
    title: "bg-gradient-to-r from-cyan-300 via-white to-violet-300 bg-clip-text text-transparent",
    accentText: "text-cyan-300",
    accentBg: "from-cyan-400 to-violet-500",
    divider: "border-white/10",
  },
  paper: {
    swatch: "from-[#f3efe6] to-[#d9d0bf]",
    label: "Paper",
    page: "bg-[#f3efe6] text-stone-900",
    card: "border-stone-900/10 bg-white/60",
    chip: "border-stone-900/10 bg-stone-900/[0.04] text-stone-700",
    muted: "text-stone-600",
    title: "text-stone-900",
    accentText: "text-teal-700",
    accentBg: "from-teal-600 to-cyan-600",
    divider: "border-stone-900/10",
  },
  terminal: {
    swatch: "from-[#04140a] to-[#0b2a16]",
    label: "Terminal",
    page: "bg-[#040a05] font-mono text-emerald-100",
    card: "border-emerald-400/20 bg-emerald-400/[0.04]",
    chip: "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-200",
    muted: "text-emerald-200/50",
    title: "text-emerald-200",
    accentText: "text-lime-300",
    accentBg: "from-lime-300 to-emerald-400",
    divider: "border-emerald-400/15",
  },
};

const dagSteps = [
  "collect_projects",
  "collect_evidence",
  "draft_story",
  "design_layout",
  "render_page",
];

const evidenceIcons = {
  task: Layers,
  commit: GitCommitHorizontal,
  doc: FileText,
};

export function PortfolioClient() {
  const [theme, setTheme] = useState<ThemeKey>("midnight");
  const [published, setPublished] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [step, setStep] = useState(dagSteps.length);
  const [justForged, setJustForged] = useState(false);

  const themeConfig = themes[theme];

  async function regenerate() {
    if (generating) return;

    setGenerating(true);
    setJustForged(false);
    setStep(0);

    for (let index = 0; index < dagSteps.length; index += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 420));
      setStep(index + 1);
    }

    setGenerating(false);
    setJustForged(true);
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
      <aside className="space-y-4">
        <section className="rounded-2xl border border-border bg-card/50 p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-medium text-foreground">
              <Sparkles className="size-3.5 text-accent-emerald" />
              Готовность портфолио
            </h2>
            <Badge variant="emerald">82%</Badge>
          </div>

          <div className="mt-5 flex items-center gap-4">
            <div
              className="relative size-24 shrink-0 rounded-full p-[5px]"
              style={{
                background: `conic-gradient(var(--accent-emerald) ${demoPortfolio.readiness * 3.6}deg, var(--muted) 0deg)`,
              }}
            >
              <div className="flex size-full flex-col items-center justify-center rounded-full bg-card">
                <span className="text-xl font-semibold tabular-nums text-foreground">
                  {demoPortfolio.readiness}%
                </span>
                <span className="text-[10px] text-muted-foreground/70">
                  evidence
                </span>
              </div>
            </div>
            <div className="min-w-0 text-xs leading-5 text-muted-foreground">
              <p className="font-medium text-foreground">
                Почти готово к публикации
              </p>
              <p className="mt-1">
                Не хватает одного артефакта: добавьте export-файл к последней
                задаче.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {[
              { label: "Завершённые задачи", value: 6, total: 6, done: true },
              { label: "Связанные коммиты", value: 4, total: 4, done: true },
              { label: "Документы и ADR", value: 2, total: 2, done: true },
              { label: "Экспорт-артефакт", value: 1, total: 2, done: false },
            ].map((row) => (
              <div key={row.label} className="flex items-center gap-2 text-xs">
                <span
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded-full border",
                    row.done
                      ? "border-accent-emerald/30 bg-accent-emerald/15 text-accent-emerald"
                      : "border-accent-amber/25 bg-accent-amber/10 text-accent-amber",
                  )}
                >
                  {row.done ? (
                    <Check className="size-2.5" />
                  ) : (
                    <span className="text-[10px]">!</span>
                  )}
                </span>
                <span className="flex-1 text-muted-foreground">{row.label}</span>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground/70">
                  {row.value}/{row.total}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card/50 p-5">
          <h2 className="flex items-center gap-2 text-xs font-medium text-foreground">
            <Palette className="size-3.5 text-accent-violet" />
            Тема страницы
          </h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {(Object.keys(themes) as ThemeKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTheme(key)}
                className={cn(
                  "rounded-xl border p-2 text-left transition",
                  theme === key
                    ? "border-primary/40 bg-primary/[0.06]"
                    : "border-border bg-muted/20 hover:border-primary/25",
                )}
              >
                <span
                  className={cn(
                    "block h-8 rounded-lg border border-border/60 bg-gradient-to-br",
                    themes[key].swatch,
                  )}
                />
                <span
                  className={cn(
                    "mt-1.5 block text-[11px]",
                    theme === key ? "text-accent-cyan" : "text-muted-foreground",
                  )}
                >
                  {themes[key].label}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card/50 p-5">
          <h2 className="flex items-center gap-2 text-xs font-medium text-accent-violet">
            <WandSparkles className="size-3.5 text-accent-violet" />
            Portfolio Forge DAG
          </h2>
          <div className="mt-3 space-y-1.5">
            {dagSteps.map((dagStep, index) => {
              const done = step > index;
              const active = generating && step === index;
              return (
                <div
                  key={dagStep}
                  className="flex items-center gap-2 text-[11px]"
                >
                  <span
                    className={cn(
                      "flex size-3.5 items-center justify-center rounded-full border",
                      done
                        ? "border-accent-emerald/30 bg-accent-emerald/15 text-accent-emerald"
                        : active
                          ? "border-primary/30 bg-primary/10 text-accent-cyan"
                          : "border-border text-muted-foreground/40",
                    )}
                  >
                    {done ? (
                      <Check className="size-2.5" />
                    ) : active ? (
                      <Loader2 className="size-2.5 motion-safe:animate-spin" />
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "font-mono",
                      done || active
                        ? "text-foreground/90"
                        : "text-muted-foreground/40",
                    )}
                  >
                    {dagStep}
                  </span>
                </div>
              );
            })}
          </div>
          <Progress
            className="mt-3"
            value={(step / dagSteps.length) * 100}
            barClassName="bg-accent-violet"
          />
          <button
            type="button"
            onClick={regenerate}
            disabled={generating}
            className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-70"
          >
            {generating ? (
              <>
                <Loader2 className="size-3.5 motion-safe:animate-spin" />
                Собираем из доказательств…
              </>
            ) : (
              <>
                <Sparkles className="size-3.5" />
                Сгенерировать заново
              </>
            )}
          </button>
          {justForged && (
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-accent-emerald">
              <CheckCircle2 className="size-3" />
              Черновик пересобран из 6 узлов графа
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card/50 p-5">
          <h2 className="flex items-center gap-2 text-xs font-medium text-foreground">
            <Layers className="size-3.5 text-accent-cyan" />
            Доказательства
          </h2>
          <div className="mt-3 space-y-2">
            {demoPortfolio.evidence.map((item) => {
              const Icon = evidenceIcons[item.kind as keyof typeof evidenceIcons];
              return (
                <div
                  key={item.key}
                  className="flex items-center gap-2.5 rounded-lg border border-border bg-muted/20 px-2.5 py-2"
                >
                  <Icon className="size-3 shrink-0 text-muted-foreground/70" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs text-foreground/85">
                      {item.label}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground/60">
                      {item.key}
                    </p>
                  </div>
                  <CheckCircle2 className="size-3 shrink-0 text-accent-emerald/70" />
                </div>
              );
            })}
          </div>
        </section>
      </aside>

      <div className="min-w-0 space-y-4">
        <section className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
          <div className="flex flex-col flex-wrap gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Rocket className="size-4 text-accent-emerald" />
                Живой предпросмотр
              </h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Каждый блок ссылается на узел графа. Опубликованная страница
                доступна anon только по RLS-политике.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPublished((current) => !current)}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-xs font-medium transition",
                  published
                    ? "border-accent-emerald/30 bg-accent-emerald/10 text-accent-emerald hover:bg-accent-emerald/15"
                    : "border-border bg-muted/20 text-foreground/85 hover:border-accent-emerald/30 hover:text-foreground",
                )}
              >
                {published ? (
                  <>
                    <Globe className="size-3.5 text-accent-emerald" />
                    Опубликовано
                  </>
                ) : (
                  <>
                    <Lock className="size-3.5 text-muted-foreground" />
                    Опубликовать
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(
                    `https://${demoPortfolio.url}`,
                  );
                }}
                title="Скопировать публичный URL"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted/20 px-3 text-xs text-muted-foreground transition hover:border-primary/30 hover:text-foreground"
              >
                <Copy className="size-3" />
                URL
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/20 px-2.5 py-1 font-mono text-muted-foreground">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  published ? "bg-accent-emerald" : "bg-accent-amber",
                )}
              />
              {demoPortfolio.url}
            </span>
            <span className="text-muted-foreground/70">
              {published
                ? "публичная страница · portfolio_pages.status = published"
                : "черновик · виден только владельцу"}
            </span>
          </div>
        </section>

        <section
          className={cn(
            "overflow-hidden rounded-2xl border border-border",
            themeConfig.page,
          )}
        >
          <div
            className={cn(
              "flex items-center gap-1.5 border-b px-4 py-2.5",
              themeConfig.divider,
            )}
          >
            <span className="size-2 rounded-full bg-accent-rose/70" />
            <span className="size-2 rounded-full bg-accent-amber/70" />
            <span className="size-2 rounded-full bg-accent-emerald/70" />
            <span
              className={cn(
                "ml-2 flex-1 truncate rounded-md border px-2.5 py-1 font-mono text-[11px]",
                themeConfig.card,
                themeConfig.muted,
              )}
            >
              {demoPortfolio.url}
            </span>
          </div>

          <div className="p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs",
                  themeConfig.chip,
                )}
              >
                <Sparkles className="size-3" />
                Portfolio Forge · собрано из 6 доказательств
              </span>
              <span
                className={cn(
                  "font-mono text-[11px]",
                  themeConfig.muted,
                )}
              >
                @alexey · {demoPortfolio.readiness}% readiness
              </span>
            </div>

            <h2
              className={cn(
                "mt-5 max-w-2xl text-balance text-3xl font-semibold leading-[1.1] tracking-[-0.03em] sm:text-4xl",
                themeConfig.title,
              )}
            >
              {demoPortfolio.title}
            </h2>
            <p
              className={cn(
                "mt-4 max-w-2xl text-[15px] leading-7 sm:text-base sm:leading-8",
                themeConfig.muted,
              )}
            >
              {demoPortfolio.tagline}
            </p>

            <div
              className={cn(
                "mt-6 overflow-hidden rounded-2xl border p-2",
                themeConfig.card,
              )}
            >
              <div className="overflow-hidden rounded-xl border border-border bg-muted">
                <Image
                  src="/portfolio/forge-dashboard.svg"
                  alt="Изометрический экран дашборда NodiFly: метрики спринта, график и готовность проекта"
                  width={1200}
                  height={800}
                  unoptimized
                  className="h-auto w-full"
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {demoPortfolio.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className={cn("rounded-xl border p-3.5", themeConfig.card)}
                >
                  <p
                    className={cn(
                      "text-xl font-semibold tracking-tight tabular-nums",
                      themeConfig.accentText,
                    )}
                  >
                    {metric.value}
                  </p>
                  <p className={cn("mt-1 text-xs leading-5", themeConfig.muted)}>
                    {metric.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {demoPortfolio.stack.map((tech) => (
                <span
                  key={tech}
                  className={cn(
                    "rounded-md border px-2.5 py-1 font-mono text-[11px]",
                    themeConfig.chip,
                  )}
                >
                  {tech}
                </span>
              ))}
            </div>

            <div
              className={cn(
                "mt-7 grid gap-3 border-t pt-6 md:grid-cols-3",
                themeConfig.divider,
              )}
            >
              {demoPortfolio.caseStudy.map((section, index) => (
                <article
                  key={section.title}
                  className={cn("rounded-xl border p-4", themeConfig.card)}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "flex size-6 items-center justify-center rounded-md bg-gradient-to-br font-mono text-[11px] font-bold text-primary-foreground",
                        themeConfig.accentBg,
                      )}
                    >
                      {index + 1}
                    </span>
                    <h3 className="text-sm font-semibold">{section.title}</h3>
                  </div>
                  <p
                    className={cn(
                      "mt-3 text-sm leading-6",
                      themeConfig.muted,
                    )}
                  >
                    {section.body}
                  </p>
                </article>
              ))}
            </div>

            <div
              className={cn(
                "mt-6 border-t pt-5",
                themeConfig.divider,
              )}
            >
              <p
                className={cn(
                  "text-[11px] font-semibold uppercase tracking-[0.18em]",
                  themeConfig.muted,
                )}
              >
                Доказательства из графа
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {demoPortfolio.evidence.map((item) => (
                  <div
                    key={item.key}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs",
                      themeConfig.card,
                    )}
                  >
                    <span
                      className={cn(
                        "font-mono text-[11px] font-semibold",
                        themeConfig.accentText,
                      )}
                    >
                      {item.key}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div
              className={cn(
                "mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-[11px]",
                themeConfig.divider,
                themeConfig.muted,
              )}
            >
              <span>Сгенерировано NodiFly · Portfolio Forge</span>
              <span className="font-mono">NF · evidence-first</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
