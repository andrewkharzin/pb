"use client";

import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  BriefcaseBusiness,
  CircleDot,
  Clock,
  FileText,
  Flame,
  GitBranch,
  GitCommitHorizontal,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import Link from "next/link";
import { createContext, useContext } from "react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { Panel } from "@/components/ui/panel";
import {
  demoEdges,
  demoNodes,
  demoProject,
  getNodeByKey,
  getOpenBlockers,
  statusLabels,
} from "@/lib/demo/data";
import { buildSnapshots, detectStall } from "@/lib/trends/snapshots";
import { cn } from "@/lib/utils";
import { useOnboarding } from "@/lib/onboarding/store";

type Task = (typeof demoNodes)[number];

function criticalPath(blocked: Task[], blockers: Map<string, Task[]>) {
  const paths = new Map<string, Task[]>();
  function pathTo(task: Task): Task[] {
    const known = paths.get(task.id);
    if (known) return known;
    paths.set(task.id, []); // Stop cycles in imported plans.
    let longest: Task[] = [];
    for (const blocker of blockers.get(task.id) ?? []) {
      const path = pathTo(blocker);
      if (path.length > longest.length) longest = path;
    }
    const path = [...longest, task];
    paths.set(task.id, path);
    return path;
  }
  let chain: Task[] = [];
  for (const task of blocked) {
    const path = pathTo(task);
    if (path.length > chain.length) chain = path;
  }
  return chain;
}

function useProjectPulse() {
  const { plan } = useOnboarding();
  const tasks = plan
    ? plan.tasks
    : demoNodes.filter((node) => ["task", "bug", "story"].includes(node.type));
  const edges = plan?.edges ?? demoEdges;
  const blockers = new Map(
    tasks.map((task) => [
      task.id,
      plan ? getOpenBlockers(task.id, tasks, edges) : getOpenBlockers(task.id),
    ]),
  );
  const blocked = tasks.filter((task) => blockers.get(task.id)?.length);
  const chain = plan
    ? criticalPath(blocked, blockers)
    : ["NF-24", "NF-27", "NF-31"]
        .map((key) => getNodeByKey(key))
        .filter((node): node is NonNullable<typeof node> => Boolean(node));
  return { plan, tasks, edges, chain, blocked, blockers };
}

const PulseContext = createContext<ReturnType<typeof useProjectPulse> | null>(
  null,
);

export function PulseProvider({ children }: { children: React.ReactNode }) {
  const pulse = useProjectPulse();
  return (
    <PulseContext.Provider value={pulse}>{children}</PulseContext.Provider>
  );
}

function usePulse() {
  const pulse = useContext(PulseContext);
  if (!pulse) throw new Error("Dashboard panels require PulseProvider");
  return pulse;
}

export function DashboardPulse() {
  const { plan, tasks, edges, chain, blocked } = usePulse();
  const projectName = plan?.project.name ?? demoProject.name;
  const sprint = plan?.project.sprint ?? demoProject.sprint;
  const done = tasks.filter((task) => task.status === "done").length;
  const progress = plan
    ? Math.round((done * 100) / (tasks.length || 1))
    : demoProject.progress;
  const inProgress = tasks.filter(
    (node) => node.status === "in_progress",
  ).length;
  const inReview = tasks.filter((node) => node.status === "review").length;
  const snapshots = buildSnapshots(tasks, { key: plan?.project.key ?? demoProject.key, progress }, edges);
  const trend = detectStall(snapshots);
  const bars = snapshots.flatMap(({ progress }, i) =>
    i ? [(snapshots[i - 1].progress + progress) / 2, progress] : [progress],
  );
  return (
    <>
      <PageHeader
        eyebrow={`Пульт проекта · ${projectName}`}
        className="[overflow-wrap:anywhere]"
        title="Контекст важнее статуса"
        description="NodiFly показывает не просто «что в работе», а что на самом деле блокирует движение, какие доказательства уже собраны и где AI может ошибиться."
        actions={
          <>
            <Badge variant="emerald" className="max-w-44">
              <span className="size-1.5 rounded-full bg-accent-emerald" />
              {sprint}
            </Badge>
            <Link
              href="/board"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
            >
              Открыть канбан
              <ArrowRight className="size-3.5" />
            </Link>
          </>
        }
      />
      <div className="nf-hairline-divider mt-3 text-border" />

      <div className="grid gap-4 [overflow-wrap:anywhere] xl:grid-cols-[1.35fr_0.9fr]">
        <Panel className="[overflow-wrap:anywhere] p-5 sm:p-6">
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="cyan">
                  <Layers className="size-3" />
                  Project Pulse
                </Badge>
                <span className="text-[11px] text-muted-foreground">
                  {plan
                    ? sprint
                    : `спринт заканчивается ${demoProject.sprintEnds}`}
                </span>
              </div>
              <h2 className="mt-4 font-display text-2xl font-medium tracking-tight text-foreground">
                {plan
                  ? projectName
                  : `Движение есть, но критическая цепочка упёрлась в NF-24`}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {plan
                  ? `Завершено задач: ${done} из ${tasks.length}. Ожидают снятия блокеров: ${blocked.length}.`
                  : `Три задачи не могут завершиться, пока AI-диспетчер не закроет блокер. Это не «красный статус», а конкретная причина и следующий шаг.`}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-center gap-3">
              <div
                className="relative size-32 rounded-full p-[6px]"
                style={{
                  background: `conic-gradient(var(--accent-ink) ${progress * 3.6}deg, var(--surface-2) 0deg)`,
                }}
              >
                <div className="flex size-full flex-col items-center justify-center rounded-full bg-card">
                  <span className="font-display text-3xl font-medium tabular-nums tracking-tight text-foreground">
                    {progress}%
                  </span>
                </div>
              </div>
              <span className="font-mono text-[10px] text-muted-foreground">
                прогресс спринта
              </span>
              <div className="space-y-2 text-center">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Контекст
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-foreground/85">
                    <ShieldCheck className="size-4 text-accent-emerald" />
                    {plan
                      ? `Связей: ${edges.length}`
                      : `${demoProject.contextHealth}% здоров`}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    AI-прогоны
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-foreground/85">
                    <Sparkles className="size-4 text-accent-ink" />
                    {plan ? "—" : `${demoProject.aiRunsToday} сегодня`}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            {[
              { label: "в графе", value: tasks.length, icon: CircleDot },
              { label: "в работе", value: inProgress, icon: Flame },
              { label: "блокеры", value: blocked.length, icon: AlertTriangle },
              { label: "в ревью", value: inReview, icon: Clock },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="nf-feature relative [--ease-standard:ease-out] hover:border-foreground/15 rounded-xl border border-border bg-card p-3"
              >
                <Icon className="size-7 rounded-lg border border-border bg-surface-2 p-1.5 text-muted-foreground" />
                <p className="mt-2 text-2xl font-medium tabular-nums text-foreground">
                  {value}
                </p>
                <p className="text-[10px] text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border pt-4">
            <div className="flex-1 basis-52">
              <h3 className="text-sm font-medium">Тренд</h3>
              <p className={cn("mt-1 text-sm", trend.stalled ? "text-accent-amber" : "text-accent-emerald")}>
                {trend.message}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Снапшоты: прогресс · блокеры · стоимость</p>
            </div>
            <div aria-hidden="true" className="flex h-14 w-32 items-end gap-1">
              {bars.map((height, i) => (
                <div key={i} className="min-h-0.5 flex-1 rounded-t bg-foreground/40" style={{ height: `${height}%` }} />
              ))}
            </div>
          </div>
        </Panel>

        <Panel className="[overflow-wrap:anywhere] p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg border border-border bg-surface-2">
                <BrainCircuit className="size-4 text-muted-foreground" />
              </span>
              <div>
                <h2 className="text-sm font-medium text-foreground">
                  AI Radar
                </h2>
                <p className="text-[10px] text-muted-foreground">
                  что важно прямо сейчас
                </p>
              </div>
            </div>
            <Badge variant="violet">live</Badge>
          </div>

          <div className="mt-4 space-y-2.5">
            <Link
              href="/graph"
              className="group flex items-start gap-3 rounded-xl border border-border bg-surface-2 p-3 hover:border-foreground/15"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent-rose" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-foreground">
                  {plan
                    ? `Критическая цепочка · заблокировано: ${blocked.length}`
                    : `Критическая цепочка: 3 задачи ждут NF-24`}
                </span>
                <span className="mt-0.5 block text-[11px] leading-5 text-muted-foreground">
                  {plan
                    ? chain.map((task) => task.key).join(" → ") ||
                      "Нет открытых блокеров"
                    : `NF-24 → NF-27 → NF-31, а также NF-35. Снимите блокер, чтобы разблокировать Portfolio Forge.`}
                </span>
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground/70 group-hover:text-foreground" />
            </Link>

            <Link
              href="/brain"
              className="group flex items-start gap-3 rounded-xl border border-border bg-surface-2 p-3 hover:border-foreground/15"
            >
              <Sparkles className="mt-0.5 size-4 shrink-0 text-accent-ink" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-foreground">
                  {plan
                    ? `Контекстная капсула · ${projectName}`
                    : `Контекстная капсула NF-35 готова`}
                </span>
                <span className="mt-0.5 block text-[11px] leading-5 text-muted-foreground">
                  {plan
                    ? `Задач: ${tasks.length} · связей: ${edges.length}`
                    : `4 узла, 2 документа и 1 коммит. Осталось проверить выводы перед ревью.`}
                </span>
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground/70 group-hover:text-foreground" />
            </Link>

            <Link
              href="/portfolio"
              className="group flex items-start gap-3 rounded-xl border border-border bg-surface-2 p-3 hover:border-foreground/15"
            >
              <BriefcaseBusiness className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-foreground">
                  {plan
                    ? `Portfolio Forge · ${projectName}`
                    : `Portfolio Forge собрал 82% доказательств`}
                </span>
                <span className="mt-0.5 block text-[11px] leading-5 text-muted-foreground">
                  {plan
                    ? `Завершено задач: ${done} из ${tasks.length}`
                    : `Не хватает одного артефакта, чтобы опубликовать кейс.`}
                </span>
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground/70 group-hover:text-foreground" />
            </Link>
          </div>
        </Panel>
      </div>
    </>
  );
}

export function CriticalChain() {
  const { plan, chain, blockers } = usePulse();
  return (
    <Panel className="[overflow-wrap:anywhere] p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
            <span aria-hidden className="font-mono text-[11px] text-muted-foreground">
              01
            </span>
            <Target className="size-4 text-accent-ink" />
            Критическая цепочка
          </h2>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {plan
              ? "Связи blocks из плана"
              : `Связи blocks из БД, а не ручные метки`}
          </p>
        </div>
        <Link
          href="/graph"
          className="text-[11px] text-muted-foreground hover:text-foreground"
        >
          Открыть граф
        </Link>
      </div>
      <div className="nf-hairline-divider mt-3 text-border" />

      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-stretch">
        {chain.map((node, index) => {
          const count = blockers.get(node.id)?.length ?? 0;
          return (
            <div
              key={node.id}
              className="flex min-w-0 flex-1 items-center gap-2 sm:basis-36"
            >
              <Link
                href={`/graph?node=${node.key}`}
                className="group min-w-0 flex-1 rounded-xl border border-border bg-card p-3 hover:border-foreground/15"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {node.key}
                  </span>
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      node.status === "in_progress"
                        ? "bg-accent-amber"
                        : "bg-muted-foreground",
                    )}
                  />
                </div>
                <p className="mt-2 line-clamp-2 text-xs font-medium leading-5 text-foreground group-hover:text-foreground">
                  {node.title}
                </p>
                <div className="mt-2 flex items-center justify-between text-[10px]">
                  <span className="text-muted-foreground">
                    {statusLabels[node.status]}
                  </span>
                  {count > 0 ? (
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-accent-rose" />
                      {count} блокер
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-accent-emerald" />
                      свободна
                    </span>
                  )}
                </div>
              </Link>
              {index < chain.length - 1 && (
                <ArrowRight className="size-4 shrink-0 rotate-90 text-muted-foreground/50 sm:rotate-0" />
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl border border-border bg-surface-2 p-3 text-[11px] leading-5 text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-accent-ink" />
        {plan
          ? chain.length
            ? `Сначала закройте ${chain[0].key}`
            : "Нет открытых блокеров"
          : `AI-диспетчер не позволит завершить NF-27 и NF-31, пока блокеры открыты. Это инвариант БД, а не договорённость в чате.`}
      </div>
    </Panel>
  );
}

export function ContextCapsule() {
  const { plan, tasks, edges, chain, blocked } = usePulse();
  return (
    <Panel className="flex flex-col justify-between [overflow-wrap:anywhere] p-5 sm:p-6">
      <div>
        <div className="flex items-center gap-2">
          <FileText className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-medium text-foreground">
            Что видит AI вместо карточки
          </h2>
        </div>
        <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
          {plan
            ? `Контекстная капсула проекта ${plan.project.name}`
            : `Контекстная капсула задачи NF-24: сама задача, 2 блокера, ADR, ветка, MR и последние решения.`}
        </p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-[10px] 2xl:grid-cols-4">
        {(plan
          ? [
              { icon: CircleDot, label: `Задач: ${tasks.length}` },
              { icon: GitBranch, label: `Связей: ${edges.length}` },
              { icon: AlertTriangle, label: `Блокеры: ${blocked.length}` },
              { icon: Target, label: `В цепочке: ${chain.length}` },
            ]
          : [
              { icon: CircleDot, label: "4 узла" },
              { icon: GitBranch, label: "1 ветка" },
              { icon: GitCommitHorizontal, label: "2 коммита" },
              { icon: FileText, label: "1 ADR" },
            ]
        ).map(({ icon: Icon, label }) => (
          <span
            key={label}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-2 py-1.5 text-muted-foreground"
          >
            <Icon className="size-3 text-muted-foreground" />
            {label}
          </span>
        ))}
      </div>
      <Link
        href="/brain"
        className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground hover:underline"
      >
        Собрать капсулу
        <ArrowRight className="size-3.5" />
      </Link>
    </Panel>
  );
}
