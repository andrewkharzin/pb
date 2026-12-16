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
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { demoPortfolio } from "@/lib/demo/data";
import { cn } from "@/lib/utils";

type ThemeKey = "midnight" | "paper" | "terminal";

const themes: Record<
  ThemeKey,
  {
    label: string;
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
    <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
      <aside className="space-y-4">
        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-medium text-white">
              <Sparkles className="size-3.5 text-emerald-300" />
              Готовность портфолио
            </h2>
            <Badge variant="emerald">82%</Badge>
          </div>

          <div className="mt-5 flex items-center gap-4">
            <div
              className="relative size-24 shrink-0 rounded-full p-[5px]"
              style={{
                background: `conic-gradient(#34d399 ${demoPortfolio.readiness * 3.6}deg, rgba(255,255,255,0.07) 0deg)`,
              }}
            >
              <div className="flex size-full flex-col items-center justify-center rounded-full bg-[#0a0f18]">
                <span className="text-xl font-semibold text-white">
                  {demoPortfolio.readiness}%
                </span>
                <span className="text-[8px] text-slate-500">evidence</span>
              </div>
            </div>
            <div className="min-w-0 text-[11px] leading-5 text-slate-400">
              <p className="font-medium text-slate-200">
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
              <div key={row.label} className="flex items-center gap-2 text-[11px]">
                <span
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded-full border",
                    row.done
                      ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
                      : "border-amber-400/25 bg-amber-400/10 text-amber-300",
                  )}
                >
                  {row.done ? (
                    <Check className="size-2.5" />
                  ) : (
                    <span className="text-[8px]">!</span>
                  )}
                </span>
                <span className="flex-1 text-slate-400">{row.label}</span>
                <span className="font-mono text-[10px] text-slate-500">
                  {row.value}/{row.total}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
          <h2 className="flex items-center gap-2 text-xs font-medium text-white">
            <Palette className="size-3.5 text-violet-300" />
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
                    ? "border-cyan-400/35 bg-cyan-400/[0.07]"
                    : "border-white/[0.07] bg-white/[0.015] hover:border-white/20",
                )}
              >
                <span
                  className={cn(
                    "block h-8 rounded-lg border border-white/10 bg-gradient-to-br",
                    key === "midnight" && "from-[#0b1628] to-[#1a0f2e]",
                    key === "paper" && "from-[#f3efe6] to-[#d9d0bf]",
                    key === "terminal" && "from-[#04140a] to-[#0b2a16]",
                  )}
                />
                <span
                  className={cn(
                    "mt-1.5 block text-[10px]",
                    theme === key ? "text-cyan-200" : "text-slate-400",
                  )}
                >
                  {themes[key].label}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-violet-400/15 bg-violet-400/[0.03] p-5">
          <h2 className="flex items-center gap-2 text-xs font-medium text-violet-100">
            <WandSparkles className="size-3.5 text-violet-300" />
            Portfolio Forge DAG
          </h2>
          <div className="mt-3 space-y-1.5">
            {dagSteps.map((dagStep, index) => {
              const done = step > index;
              const active = generating && step === index;
              return (
                <div
                  key={dagStep}
                  className="flex items-center gap-2 text-[10px]"
                >
                  <span
                    className={cn(
                      "flex size-3.5 items-center justify-center rounded-full border",
                      done
                        ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-300"
                        : active
                          ? "border-cyan-400/30 bg-cyan-400/10 text-cyan-300"
                          : "border-white/10 text-slate-600",
                    )}
                  >
                    {done ? (
                      <Check className="size-2.5" />
                    ) : active ? (
                      <Loader2 className="size-2.5 animate-spin" />
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "font-mono",
                      done || active ? "text-slate-300" : "text-slate-600",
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
            barClassName="from-violet-400 to-cyan-300"
          />
          <button
            type="button"
            onClick={regenerate}
            disabled={generating}
            className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-400 to-cyan-300 text-[11px] font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-70"
          >
            {generating ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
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
            <p className="mt-2 flex items-center gap-1.5 text-[10px] text-emerald-300">
              <CheckCircle2 className="size-3" />
              Черновик пересобран из 6 узлов графа
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
          <h2 className="flex items-center gap-2 text-xs font-medium text-white">
            <Layers className="size-3.5 text-cyan-300" />
            Доказательства
          </h2>
          <div className="mt-3 space-y-2">
            {demoPortfolio.evidence.map((item) => {
              const Icon = evidenceIcons[item.kind as keyof typeof evidenceIcons];
              return (
                <div
                  key={item.key}
                  className="flex items-center gap-2.5 rounded-lg border border-white/[0.05] bg-white/[0.015] px-2.5 py-2"
                >
                  <Icon className="size-3 shrink-0 text-slate-500" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[10px] text-slate-300">
                      {item.label}
                    </p>
                    <p className="font-mono text-[9px] text-slate-600">
                      {item.key}
                    </p>
                  </div>
                  <CheckCircle2 className="size-3 shrink-0 text-emerald-400/70" />
                </div>
              );
            })}
          </div>
        </section>
      </aside>

      <div className="min-w-0 space-y-4">
        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-medium text-white">
                <Rocket className="size-4 text-emerald-300" />
                Живой предпросмотр
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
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
                    ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/15"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-emerald-400/30 hover:text-white",
                )}
              >
                {published ? (
                  <>
                    <Globe className="size-3.5 text-emerald-300" />
                    Опубликовано
                  </>
                ) : (
                  <>
                    <Lock className="size-3.5 text-slate-500" />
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
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-xs text-slate-400 transition hover:border-cyan-400/30 hover:text-white"
              >
                <Copy className="size-3" />
                URL
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-slate-400">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  published ? "bg-emerald-300" : "bg-amber-300",
                )}
              />
              {demoPortfolio.url}
            </span>
            <span className="text-slate-600">
              {published
                ? "публичная страница · portfolio_pages.status = published"
                : "черновик · виден только владельцу"}
            </span>
          </div>
        </section>

        <section
          className={cn(
            "overflow-hidden rounded-2xl border border-white/[0.08]",
            themeConfig.page,
          )}
        >
          <div
            className={cn(
              "flex items-center gap-1.5 border-b px-4 py-2.5",
              themeConfig.divider,
            )}
          >
            <span className="size-2 rounded-full bg-rose-400/70" />
            <span className="size-2 rounded-full bg-amber-300/70" />
            <span className="size-2 rounded-full bg-emerald-400/70" />
            <span
              className={cn(
                "ml-2 flex-1 truncate rounded-md border px-2 py-1 font-mono text-[9px]",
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
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px]",
                  themeConfig.chip,
                )}
              >
                <Sparkles className="size-2.5" />
                Portfolio Forge · собрано из 6 доказательств
              </span>
              <span
                className={cn(
                  "font-mono text-[9px]",
                  themeConfig.muted,
                )}
              >
                @alexey · {demoPortfolio.readiness}% readiness
              </span>
            </div>

            <h2
              className={cn(
                "mt-5 max-w-2xl text-2xl font-semibold leading-tight tracking-tight sm:text-4xl",
                themeConfig.title,
              )}
            >
              {demoPortfolio.title}
            </h2>
            <p
              className={cn(
                "mt-3 max-w-2xl text-xs leading-6 sm:text-sm",
                themeConfig.muted,
              )}
            >
              {demoPortfolio.tagline}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {demoPortfolio.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className={cn("rounded-xl border p-3", themeConfig.card)}
                >
                  <p
                    className={cn(
                      "text-lg font-semibold tracking-tight",
                      themeConfig.accentText,
                    )}
                  >
                    {metric.value}
                  </p>
                  <p className={cn("mt-0.5 text-[9px]", themeConfig.muted)}>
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
                    "rounded-md border px-2 py-1 font-mono text-[9px]",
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
                        "flex size-5 items-center justify-center rounded-md bg-gradient-to-br font-mono text-[9px] font-bold text-slate-950",
                        themeConfig.accentBg,
                      )}
                    >
                      {index + 1}
                    </span>
                    <h3 className="text-xs font-medium">{section.title}</h3>
                  </div>
                  <p
                    className={cn(
                      "mt-2.5 text-[10px] leading-5",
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
                  "text-[9px] font-semibold uppercase tracking-[0.2em]",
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
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-[10px]",
                      themeConfig.card,
                    )}
                  >
                    <span
                      className={cn(
                        "font-mono text-[9px]",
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
                "mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-[9px]",
                themeConfig.divider,
                themeConfig.muted,
              )}
            >
              <span>Сгенерировано Project Brain · Portfolio Forge</span>
              <span className="font-mono">BRAIN · evidence-first</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
