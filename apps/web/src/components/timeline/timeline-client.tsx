"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  demoColumns, demoEdges, demoNodes, demoProject, statusLabels,
  type DemoColumn, type DemoEdge, type DemoNode, type DemoStatus,
} from "@/lib/demo/data";
import { useOnboarding } from "@/lib/onboarding/store";
import { ContextBanner } from "@/components/onboarding/context-banner";
import { cn } from "@/lib/utils";

const SPRINT_DAYS = 14;
const DAY_MS = 86400000;
const FIXED_ANCHOR = Date.UTC(2026, 11, 14);
const base = { backlog: 0, todo: 1, in_progress: 2, review: 6, done: 0 };
const weight = { low: 0, medium: 1, high: 2, urgent: 2 };
const colors: Record<DemoStatus, { dot: string; bar: string }> = {
  backlog: { dot: "bg-muted-foreground", bar: "bg-muted ring-muted-foreground/40" },
  todo: { dot: "bg-accent-cyan", bar: "bg-accent-cyan/15 ring-accent-cyan/50" },
  in_progress: { dot: "bg-accent-amber", bar: "bg-accent-amber/15 ring-accent-amber/50" },
  review: { dot: "bg-accent-violet", bar: "bg-accent-violet/15 ring-accent-violet/50" },
  done: { dot: "bg-accent-emerald", bar: "bg-accent-emerald/15 ring-accent-emerald/50" },
};

function schedule(tasks: DemoNode[], edges: DemoEdge[], columns: DemoColumn[], anchor: number) {
  const days = Array.from({ length: SPRINT_DAYS }, (_, i) => new Date(anchor + i * DAY_MS));
  const groups = demoColumns.map(({ key }) => {
    const rows = tasks.filter((task) => task.status === key)
      .sort((a, b) => a.position - b.position)
      .map((task, index) => ({
        task,
        start: base[key] + index % 5,
        duration: Math.max(1, Math.min(5, 1 + Math.round((100 - task.progress) / 25) + weight[task.priority])),
        blockers: [] as string[],
        targets: [] as string[],
      }));
    return { key, label: columns.find((c) => c.key === key)?.label ?? statusLabels[key], rows };
  }).filter(({ rows }) => rows.length);
  const rows = groups.flatMap((group) => group.rows);
  const byId = new Map(rows.map((row) => [row.task.id, row]));
  const dependencies = edges.flatMap((edge) => {
    const source = byId.get(edge.sourceId);
    const target = byId.get(edge.targetId);
    if (edge.relation !== "blocks" || !source || !target) return [];
    source.targets.push(target.task.id);
    if (source.task.status !== "done") target.blockers.push(source.task.key);
    return [{ source, target }];
  });
  for (let pass = 0; pass < 3; pass++) {
    for (const { source, target } of dependencies) {
      target.start = Math.min(SPRINT_DAYS - 1, Math.max(target.start, source.start + source.duration));
    }
  }

  // Reserve the final day for the last task when a chain reaches the sprint boundary.
  const fitted = new Set<string>();
  function fit(row: typeof rows[number]) {
    if (fitted.has(row.task.id)) return row.start;
    fitted.add(row.task.id);
    const limit = Math.min(SPRINT_DAYS, ...row.targets.map((id) => fit(byId.get(id)!)));
    row.start = Math.max(0, Math.min(row.start, limit - 1));
    row.duration = Math.min(row.duration, limit - row.start);
    return row.start;
  }
  rows.forEach(fit);
  return { groups, days };
}

function TaskLabel({ task }: { task: DemoNode }) {
  return (
    <div className="sticky left-0 z-10 flex h-10 w-[100cqw] max-w-full items-center gap-2 border-b border-border bg-card px-3 text-xs lg:col-span-full lg:row-start-1 lg:w-[260px] lg:border-r">
      <span className={cn("size-1.5 shrink-0 rounded-full", colors[task.status].dot)} />
      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{task.key}</span>
      <span className="flex-1 truncate" title={task.title}>{task.title}</span>
      <Link href={`/brain?task=${encodeURIComponent(task.key)}`} aria-label={`Разобрать ${task.key} с AI`} title="Разобрать с AI" className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-primary">
        <Sparkles className="size-3.5" />
      </Link>
    </div>
  );
}

export function TimelineClient() {
  const router = useRouter();
  const { plan, columns = demoColumns } = useOnboarding();
  const tasks = plan?.tasks ?? demoNodes;
  const edges = plan?.edges ?? demoEdges;
  const project = plan?.project ?? demoProject;
  const anchor = plan?.createdAt
    ? Math.floor(new Date(plan.createdAt).getTime() / DAY_MS) * DAY_MS
    : FIXED_ANCHOR;
  const { groups, days } = useMemo(() => schedule(tasks, edges, columns, anchor), [tasks, edges, columns, anchor]);
  const [today, setToday] = useState<number | null>(null);
  const [compact, setCompact] = useState(false);
  const [showBlockers, setShowBlockers] = useState(true);
  useEffect(() => {
    setToday(Math.floor((Date.now() - anchor) / DAY_MS));
  }, [anchor]);

  if (!tasks.length) {
    return <p className="rounded-2xl border border-border bg-card/50 p-8 text-center text-sm text-muted-foreground">Добавьте задачи на доску, и здесь появится план спринта.</p>;
  }

  const sprintEnds = "sprintEnds" in project && typeof project.sprintEnds === "string"
    ? project.sprintEnds
    : days[SPRINT_DAYS - 1].toLocaleDateString("ru-RU", { timeZone: "UTC" });
  const month = new Intl.DateTimeFormat("ru-RU", { month: "long", timeZone: "UTC" });
  const months = [...new Set(days.map((day) => month.format(day)))].join(" — ");
  const grid = "grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)]";
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card/50 text-foreground">
      <ContextBanner className="m-3" />
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3 text-[11px] text-muted-foreground">
        {groups.map(({ key, label }) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <span className={cn("size-1.5 rounded-full", colors[key].dot)} />{label}
          </span>
        ))}
        <span className="tabular-nums">{project.sprint} · {sprintEnds}</span>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          Масштаб:
          <div className="inline-flex rounded-lg border border-border p-0.5">
            {["Неделя", "Спринт"].map((label, index) => (
              <button key={label} type="button" aria-pressed={compact === (index === 0)} onClick={() => setCompact(index === 0)} className="h-8 rounded-md px-2 hover:text-foreground aria-pressed:bg-primary/10 aria-pressed:text-foreground">
                {label}
              </button>
            ))}
          </div>
          <button type="button" aria-pressed={showBlockers} onClick={() => setShowBlockers(!showBlockers)} className="h-9 rounded-lg border border-border px-3 aria-pressed:border-accent-rose/30 aria-pressed:bg-accent-rose/10 aria-pressed:text-accent-rose">
            Показать блокеры
          </button>
        </div>
      </div>
      <div className="nf-no-scrollbar @container max-h-[70vh] overflow-auto">
        <div className={cn("relative", compact ? "w-[525px] lg:w-[785px]" : "w-[1050px] lg:w-[1310px]")}>
          <div className="pointer-events-none absolute inset-0 grid grid-cols-14 lg:left-[260px]">
            {days.map((day, i) => (
              <div key={i} className={cn("border-l border-border/60", [0, 6].includes(day.getUTCDay()) && "bg-muted/50", today === i && "border-l-primary")} />
            ))}
          </div>
          <div className={cn(grid, "sticky top-0 z-20 border-b border-border bg-card text-xs")}>
            <div className="sticky left-0 z-10 col-span-full row-start-1 hidden w-[260px] items-center border-r border-border bg-card px-3 font-medium lg:flex">Задача</div>
            <div className="text-[11px] text-muted-foreground lg:col-start-2 lg:row-start-1">
              <span className="sticky left-3 inline-block py-1 capitalize lg:left-[272px]">{months}</span>
              <div className="grid grid-cols-14 text-center tabular-nums">
                {days.map((day, i) => (
                  <span key={i} title={day.toLocaleDateString("ru-RU", { timeZone: "UTC" })} className={cn("py-1", [0, 6].includes(day.getUTCDay()) && "bg-muted/50", today === i && "bg-primary/10 font-bold text-primary")}>
                    {i + 1}{today === i && <span className="sr-only"> — сегодня</span>}
                  </span>
                ))}
              </div>
            </div>
          </div>
          {groups.map(({ key, label, rows }) => (
            <div key={key}>
              <h2 className="relative border-b border-border bg-muted/60 text-[11px] font-medium">
                <span className="sticky left-0 inline-flex h-7 items-center gap-2 px-3">
                  <span className={cn("size-2 rounded-full", colors[key].dot)} />{label} · {rows.length}
                </span>
              </h2>
              {rows.map(({ task, start, duration, blockers }) => (
                <div key={task.id} className={cn(grid, "hover:bg-primary/5 focus-within:bg-primary/5")}>
                  <TaskLabel task={task} />
                  <div className="relative h-10 border-b border-border/60 lg:col-start-2 lg:row-start-1">
                    <button
                      type="button"
                      onClick={() => router.push(`/graph?node=${encodeURIComponent(task.key)}`)}
                      title={`${task.key} · ${task.title} · ${task.progress}%${blockers.length ? ` · Блокеры: ${blockers.join(", ")}` : ""}`}
                      aria-label={`Открыть ${task.key} в графе: ${task.title}, дни ${start + 1}–${start + duration}`}
                      style={{ left: `${start * 100 / SPRINT_DAYS}%`, width: `${duration * 100 / SPRINT_DAYS}%` }}
                      className={cn("nf-bar-in absolute top-1.5 flex h-7 items-center justify-center rounded-md font-mono text-[10px] ring-1 ring-inset hover:ring-primary", colors[key].bar)}
                    >
                      <span className="absolute inset-y-0 left-0 rounded-md bg-foreground/15" style={{ width: `${task.progress}%` }} />
                      <span className="relative truncate">{task.key}</span>
                      {blockers.length > 0 && (
                        <>
                          {showBlockers && <span className="absolute -left-3 text-sm text-accent-rose">└</span>}
                          <span className={cn("absolute -top-0.5 left-0 size-1.5 rounded-full bg-accent-rose", showBlockers && "ring-2 ring-accent-rose/30")} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
