import type { Metadata } from "next";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  BriefcaseBusiness,
  CheckCircle2,
  CircleDot,
  Clock,
  Columns3,
  FileText,
  Flame,
  GitBranch,
  GitCommitHorizontal,
  Layers,
  Network,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { Panel } from "@/components/ui/panel";
import {
  demoActivity,
  demoAiRuns,
  demoNodes,
  demoProject,
  getNodeByKey,
  getOpenBlockers,
  statusLabels,
} from "@/lib/demo/data";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Обзор — Project Brain",
};

const toneClasses = {
  cyan: "border-cyan-400/20 bg-cyan-400/10 text-cyan-300",
  violet: "border-violet-400/20 bg-violet-400/10 text-violet-300",
  rose: "border-rose-400/20 bg-rose-400/10 text-rose-300",
  amber: "border-amber-400/20 bg-amber-400/10 text-amber-300",
  emerald: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
};

const quickLinks = [
  {
    href: "/board",
    icon: Columns3,
    title: "Канбан с guardrails",
    text: "Попробуйте завершить заблокированную задачу — AI не даст.",
    accent: "from-cyan-400/15",
  },
  {
    href: "/graph",
    icon: Network,
    title: "Живой граф контекста",
    text: "Блокеры, документы и коммиты в одном интерактивном полотне.",
    accent: "from-violet-500/15",
  },
  {
    href: "/brain",
    icon: Sparkles,
    title: "AI-диспетчер",
    text: "Соберите контекстную капсулу и запустите разбор задачи.",
    accent: "from-amber-400/15",
  },
  {
    href: "/portfolio",
    icon: BriefcaseBusiness,
    title: "Portfolio Forge",
    text: "Портфолио из доказательств: задач, коммитов и документов.",
    accent: "from-emerald-400/15",
  },
];

export default function DashboardPage() {
  const tasks = demoNodes.filter((node) =>
    ["task", "bug", "story"].includes(node.type),
  );
  const inProgress = tasks.filter(
    (node) => node.status === "in_progress",
  ).length;
  const inReview = tasks.filter((node) => node.status === "review").length;
  const blocked = tasks.filter(
    (node) => getOpenBlockers(node.id).length > 0,
  );
  const chain = ["BRAIN-24", "BRAIN-27", "BRAIN-31"]
    .map((key) => getNodeByKey(key))
    .filter((node): node is NonNullable<typeof node> => Boolean(node));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Пульт проекта"
        title="Контекст важнее статуса"
        description="Project Brain показывает не просто «что в работе», а что на самом деле блокирует движение, какие доказательства уже собраны и где AI может ошибиться."
        actions={
          <>
            <Badge variant="emerald">
              <span className="size-1.5 rounded-full bg-emerald-300" />
              {demoProject.sprint}
            </Badge>
            <Link
              href="/board"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-300 to-blue-400 px-3.5 text-xs font-semibold text-slate-950 transition hover:brightness-110"
            >
              Открыть канбан
              <ArrowRight className="size-3.5" />
            </Link>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.35fr_0.9fr]">
        <Panel className="p-5 sm:p-6">
          <div className="absolute -right-20 -top-20 size-64 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="cyan">
                  <Layers className="size-3" />
                  Project Pulse
                </Badge>
                <span className="text-[11px] text-slate-500">
                  спринт заканчивается {demoProject.sprintEnds}
                </span>
              </div>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight text-white">
                Движение есть, но критическая цепочка упёрлась в BRAIN-24
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Три задачи не могут завершиться, пока AI-диспетчер не закроет
                блокер. Это не «красный статус», а конкретная причина и
                следующий шаг.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "в графе", value: tasks.length, icon: CircleDot },
                  { label: "в работе", value: inProgress, icon: Flame },
                  { label: "заблокировано", value: blocked.length, icon: AlertTriangle },
                  { label: "в ревью", value: inReview, icon: Clock },
                ].map(({ label, value, icon: Icon }) => (
                  <div
                    key={label}
                    className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"
                  >
                    <Icon className="size-3.5 text-slate-500" />
                    <p className="mt-2 text-xl font-semibold text-white">
                      {value}
                    </p>
                    <p className="text-[10px] text-slate-500">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-4">
              <div
                className="relative size-36 rounded-full p-[6px]"
                style={{
                  background: `conic-gradient(#22d3ee ${demoProject.progress * 3.6}deg, rgba(255,255,255,0.07) 0deg)`,
                }}
              >
                <div className="flex size-full flex-col items-center justify-center rounded-full bg-[#080d15]">
                  <span className="text-3xl font-semibold tracking-tight text-white">
                    {demoProject.progress}%
                  </span>
                  <span className="text-[10px] text-slate-500">
                    прогресс спринта
                  </span>
                </div>
              </div>
              <div className="hidden space-y-3 sm:block">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    Контекст
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-emerald-300">
                    <ShieldCheck className="size-4" />
                    {demoProject.contextHealth}% здоров
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    AI-прогоны
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-cyan-300">
                    <Sparkles className="size-4" />
                    {demoProject.aiRunsToday} сегодня
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Panel>

        <Panel className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg border border-violet-400/20 bg-violet-400/10">
                <BrainCircuit className="size-4 text-violet-300" />
              </span>
              <div>
                <h2 className="text-sm font-medium text-white">AI Radar</h2>
                <p className="text-[10px] text-slate-500">
                  что важно прямо сейчас
                </p>
              </div>
            </div>
            <Badge variant="violet">live</Badge>
          </div>

          <div className="mt-4 space-y-2.5">
            <Link
              href="/graph"
              className="group flex items-start gap-3 rounded-xl border border-rose-400/15 bg-rose-400/[0.05] p-3 transition hover:border-rose-400/30"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-300" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-rose-100">
                  Критическая цепочка: 3 задачи ждут BRAIN-24
                </span>
                <span className="mt-0.5 block text-[11px] leading-5 text-slate-400">
                  BRAIN-24 → BRAIN-27 → BRAIN-31, а также BRAIN-35. Снимите
                  блокер, чтобы разблокировать Portfolio Forge.
                </span>
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-slate-600 group-hover:text-rose-300" />
            </Link>

            <Link
              href="/brain"
              className="group flex items-start gap-3 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] p-3 transition hover:border-cyan-400/30"
            >
              <Sparkles className="mt-0.5 size-4 shrink-0 text-cyan-300" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-cyan-100">
                  Контекстная капсула BRAIN-35 готова
                </span>
                <span className="mt-0.5 block text-[11px] leading-5 text-slate-400">
                  4 узла, 2 документа и 1 коммит. Осталось проверить выводы
                  перед ревью.
                </span>
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-slate-600 group-hover:text-cyan-300" />
            </Link>

            <Link
              href="/portfolio"
              className="group flex items-start gap-3 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.04] p-3 transition hover:border-emerald-400/30"
            >
              <BriefcaseBusiness className="mt-0.5 size-4 shrink-0 text-emerald-300" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-emerald-100">
                  Portfolio Forge собрал 82% доказательств
                </span>
                <span className="mt-0.5 block text-[11px] leading-5 text-slate-400">
                  Не хватает одного артефакта, чтобы опубликовать кейс.
                </span>
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-slate-600 group-hover:text-emerald-300" />
            </Link>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {quickLinks.map(({ href, icon: Icon, title, text, accent }) => (
          <Link
            key={href}
            href={href}
            className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 transition hover:border-white/20 hover:bg-white/[0.04]"
          >
            <div
              className={cn(
                "pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent opacity-0 transition group-hover:opacity-100",
                accent,
              )}
            />
            <div className="relative flex items-center justify-between">
              <span className="flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04]">
                <Icon className="size-4 text-cyan-300" />
              </span>
              <ArrowUpRight className="size-3.5 text-slate-600 transition group-hover:text-white" />
            </div>
            <h3 className="relative mt-4 text-sm font-medium text-white">
              {title}
            </h3>
            <p className="relative mt-1.5 text-[11px] leading-5 text-slate-500">
              {text}
            </p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <Panel className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-medium text-white">
                <Target className="size-4 text-rose-300" />
                Критическая цепочка
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Связи blocks из БД, а не ручные метки
              </p>
            </div>
            <Link
              href="/graph"
              className="text-[11px] text-cyan-300 hover:text-cyan-200"
            >
              Открыть граф
            </Link>
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-stretch">
            {chain.map((node, index) => {
              const blockers = getOpenBlockers(node.id);
              return (
                <div key={node.id} className="flex flex-1 items-center gap-2">
                  <Link
                    href={`/graph?node=${node.key}`}
                    className="group min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 transition hover:border-cyan-400/30"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-slate-500">
                        {node.key}
                      </span>
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          node.status === "in_progress"
                            ? "bg-amber-300"
                            : "bg-slate-500",
                        )}
                      />
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs font-medium leading-5 text-slate-200 group-hover:text-white">
                      {node.title}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[10px]">
                      <span className="text-slate-500">
                        {statusLabels[node.status]}
                      </span>
                      {blockers.length > 0 ? (
                        <span className="text-rose-300">
                          {blockers.length} блокер
                        </span>
                      ) : (
                        <span className="text-emerald-300">свободна</span>
                      )}
                    </div>
                  </Link>
                  {index < chain.length - 1 && (
                    <ArrowRight className="size-4 shrink-0 rotate-90 text-rose-400/60 sm:rotate-0" />
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/15 bg-amber-400/[0.05] p-3 text-[11px] leading-5 text-amber-100/80">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-amber-300" />
            AI-диспетчер не позволит завершить BRAIN-27 и BRAIN-31, пока
            блокеры открыты. Это инвариант БД, а не договорённость в чате.
          </div>
        </Panel>

        <Panel className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-medium text-white">
              <ActivityIcon />
              Лента контекста
            </h2>
            <span className="text-[10px] text-slate-600">live demo</span>
          </div>

          <div className="mt-4 space-y-3">
            {demoActivity.map((item) => (
              <div key={item.id} className="flex items-start gap-3">
                <span
                  className={cn(
                    "mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border",
                    toneClasses[item.tone],
                  )}
                >
                  <CircleDot className="size-3" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] leading-5 text-slate-400">
                    <span className="font-medium text-slate-200">
                      {item.actor}
                    </span>{" "}
                    {item.action}{" "}
                    <span className="font-mono text-[10px] text-cyan-300">
                      {item.target}
                    </span>
                  </p>
                  <p className="text-[10px] text-slate-600">{item.time}</p>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-medium text-white">
              <TrendingUp className="size-4 text-cyan-300" />
              Последние AI-прогоны
            </h2>
            <Link
              href="/brain"
              className="text-[11px] text-cyan-300 hover:text-cyan-200"
            >
              Все прогоны
            </Link>
          </div>
          <div className="mt-4 space-y-2">
            {demoAiRuns.slice(0, 3).map((run) => (
              <div
                key={run.id}
                className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03]">
                  <Sparkles className="size-3.5 text-violet-300" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-slate-200">
                    {run.label}
                  </p>
                  <p className="truncate text-[10px] text-slate-500">
                    {run.taskKey} · {run.model} · {run.time}
                  </p>
                </div>
                <Badge
                  variant={
                    run.status === "running"
                      ? "amber"
                      : run.status === "failed"
                        ? "rose"
                        : "emerald"
                  }
                >
                  {run.status === "running"
                    ? "running"
                    : run.status === "failed"
                      ? "failed"
                      : "done"}
                </Badge>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="size-4 text-violet-300" />
              <h2 className="text-sm font-medium text-white">
                Что видит AI вместо карточки
              </h2>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">
              Контекстная капсула задачи BRAIN-24: сама задача, 2 блокера, ADR,
              ветка, MR и последние решения.
            </p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-[10px] sm:grid-cols-4">
            {[
              { icon: CircleDot, label: "4 узла" },
              { icon: GitBranch, label: "1 ветка" },
              { icon: GitCommitHorizontal, label: "2 коммита" },
              { icon: FileText, label: "1 ADR" },
            ].map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.025] px-2 py-1.5 text-slate-400"
              >
                <Icon className="size-3 text-cyan-300" />
                {label}
              </span>
            ))}
          </div>
          <Link
            href="/brain"
            className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-300 hover:text-cyan-200"
          >
            Собрать капсулу
            <ArrowRight className="size-3.5" />
          </Link>
        </Panel>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-5 py-4">
        <p className="text-[11px] leading-5 text-slate-500">
          <span className="font-medium text-slate-300">Не ещё один трекер.</span>{" "}
          Граф, guardrails и доказательства вместо ручных статусов.
        </p>
        <Link
          href="/why"
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-300 hover:text-cyan-200"
        >
          Чем Project Brain отличается
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}

function ActivityIcon() {
  return <CheckCircle2 className="size-4 text-emerald-300" />;
}
