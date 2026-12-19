"use client";

import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  GitBranch,
  GripVertical,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  demoEdges,
  demoNodes,
  demoPeople,
  getOpenBlockers,
  priorityMeta,
  statusLabels,
  type DemoNode,
  type DemoStatus,
} from "@/lib/demo/data";
import { useOnboarding } from "@/lib/onboarding/store";
import { demoBlueprint } from "@/lib/demo/blueprint";
import { parentProgress, subtaskTree } from "@/lib/project/blueprint";
import { NodeDrawer } from "./node-drawer";
import { rubles, useValueModel } from "@/lib/value/use-value-model";
import { ContextBanner } from "@/components/onboarding/context-banner";
import { openDeployGate } from "@/components/onboarding/deploy-gate";
import { cn } from "@/lib/utils";

const assigneeOptions = [
  { value: "all", label: "Все участники" },
  { value: "alex", label: "Алексей" },
  { value: "mira", label: "Мира" },
  { value: "oleg", label: "Олег" },
  { value: "none", label: "Без исполнителя" },
];

const flowColors: Record<DemoStatus, string> = {
  backlog: "bg-muted",
  todo: "bg-surface-2",
  in_progress: "bg-accent-amber/85",
  review: "bg-surface-2",
  done: "bg-accent-emerald/80",
};

type Toast = {
  message: string;
  tone: "success" | "error" | "info";
};

export function BoardClient() {
  const { plan, columns, boardTasks: items, saveTasks } = useOnboarding();
  const { tasks } = useValueModel();
  const values = useMemo(() => new Map(tasks.map((task) => [task.taskId, task])), [tasks]);
  const { parents, children } = useMemo(() => subtaskTree(items), [items]);
  const [drawer, setDrawer] = useState<{ id: string; add?: boolean } | null>(null);
  const selected = items.find(n => n.id === drawer?.id);
  const [query, setQuery] = useState("");
  const [assignee, setAssignee] = useState("all");
  const [onlyBlocked, setOnlyBlocked] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<DemoStatus | null>(null);
  const [addingColumn, setAddingColumn] = useState<DemoStatus | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const edges = plan?.edges ?? demoEdges;

  function addChild(parent: DemoNode, title: string) {
    const index = (children.get(parent.id)?.length ?? 0) + 1;
    const number = Math.max(...items.map(t => t.number)) + 1;
    saveTasks([...items, {
      id: `${parent.id}.${index}`, key: `${parent.key}.${index}`, parentId: parent.id,
      number, position: index - 1, title, type: "task", summary: parent.title,
      status: parent.status, progress: parent.status === "done" ? 100 : 0,
      priority: parent.priority, assignee: parent.assignee, tags: [], comments: 0, updatedAt: "только что",
    }]);
  }

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!copiedId) return;
    const timeout = window.setTimeout(() => setCopiedId(null), 1600);
    return () => window.clearTimeout(timeout);
  }, [copiedId]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return parents.filter((node) => {
      const matchesQuery =
        !normalized ||
        `${node.key} ${node.title} ${node.tags.join(" ")} ${children.get(node.id)?.map(t => `${t.key} ${t.title}`).join(" ") ?? ""}`
          .toLowerCase()
          .includes(normalized);

      const matchesAssignee =
        assignee === "all"
          ? true
          : assignee === "none"
            ? node.assignee === null
            : node.assignee?.name ===
              demoPeople[assignee as keyof typeof demoPeople]?.name;

      const matchesBlocked =
        !onlyBlocked || getOpenBlockers(node.id, items, edges).length > 0;

      return matchesQuery && matchesAssignee && matchesBlocked;
    });
  }, [assignee, edges, items, onlyBlocked, query, parents, children]);

  const blockedCount = items.filter(
    (node) => getOpenBlockers(node.id, items, edges).length > 0,
  ).length;

  const flowStats = columns.map((column) => ({
    ...column,
    count: parents.filter((node) => node.status === column.key).length,
  }));

  const isFiltered =
    query.trim().length > 0 || assignee !== "all" || onlyBlocked;

  function moveNode(nodeId: string, nextStatus: DemoStatus) {
    const node = items.find((item) => item.id === nodeId);
    if (!node || node.status === nextStatus) return;
    if (!plan) openDeployGate();

    if (nextStatus === "done") {
      const blockers = getOpenBlockers(node.id, items, edges);

      if (blockers.length > 0) {
        setToast({
          tone: "error",
          message: `Guardrail: ${node.key} нельзя завершить — открыт блокер ${blockers
            .map((blocker) => blocker.key)
            .join(", ")}.`,
        });
        return;
      }
    }

    saveTasks(
      items.map((item) =>
        item.id === nodeId || (item.parentId === nodeId && (item.status !== "done" || node.status === "done"))
          ? {
              ...item,
              status: nextStatus,
              progress:
                nextStatus === "done"
                  ? 100
                  : nextStatus === "in_progress"
                    ? Math.max(item.progress, 20)
            : item.status === "done" ? 0 : item.progress,
              updatedAt: "только что",
            }
          : item,
      ),
    );

    setToast({
      tone: "success",
      message: `${node.key} → ${statusLabels[nextStatus]}. ${plan ? "Изменение уйдёт в project:brain." : "Изменение только в демо."}`,
    });
  }

  function handleDrop(nextStatus: DemoStatus) {
    if (draggedId) moveNode(draggedId, nextStatus);
    setDraggedId(null);
    setDragOver(null);
  }

  function addTask(column: DemoStatus) {
    const title = newTitle.trim();
    if (!title) return;
    if (!plan) openDeployGate();

    const nextNumber =
      Math.max(...items.map((item) => item.number), 0) + 1;

    const node: DemoNode = {
      id: `new-${nextNumber}`,
      key: `${plan?.project.key ?? "NF"}-${nextNumber}`,
      number: nextNumber,
      type: "task",
      title,
      summary: "Новая задача. Контекст пока пуст — AI предложит связи.",
      status: column,
      priority: "medium",
      assignee: null,
      tags: ["new"],
      progress: 0,
      comments: 0,
      updatedAt: "только что",
      position: items.filter((item) => item.status === column).length,
    };

    saveTasks([...items, node]);
    setNewTitle("");
    setAddingColumn(null);
    setToast({
      tone: "info",
      message: `${node.key} создана. AI-диспетчер предложит блокеры и связи.`,
    });
  }

  async function copyCapsule(node: DemoNode) {
    const blockers = getOpenBlockers(node.id, items, edges);
    const text = [
      `# ${node.key} — ${node.title}`,
      `Статус: ${statusLabels[node.status]} · приоритет: ${priorityMeta[node.priority].label}`,
      "",
      node.summary,
      "",
      blockers.length
        ? `Блокеры: ${blockers.map((blocker) => `${blocker.key} (${statusLabels[blocker.status]})`).join(", ")}`
        : "Блокеров нет.",
      `Git: ${node.git?.map((link) => link.label).join(", ") || "нет связей"}`,
      "",
      "Контекст собран NodiFly из подграфа задачи.",
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(node.id);
      setToast({
        tone: "success",
        message: `Контекстная капсула ${node.key} скопирована.`,
      });
    } catch {
      setToast({
        tone: "error",
        message: "Браузер не разрешил доступ к буферу обмена.",
      });
    }
  }

  return (
    <div className="mt-0 min-w-0 space-y-3">
      <ContextBanner />
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:gap-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="hidden shrink-0 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/70 lg:inline">
            Поток спринта
          </span>
          <div className="flex h-2 max-w-md flex-1 gap-0.5 overflow-hidden rounded-full bg-surface-2">
            {flowStats.map((column) =>
              column.count > 0 ? (
                <span
                  key={column.key}
                  title={`${column.label}: ${column.count}`}
                  className={cn("h-full rounded-full", flowColors[column.key])}
                  style={{ width: `${(column.count / parents.length) * 100}%` }}
                />
              ) : null,
            )}
          </div>
          <div className="hidden flex-wrap items-center gap-3 text-[10px] tabular-nums text-muted-foreground md:flex">
            {flowStats.map((column) => (
              <span key={column.key} className="inline-flex items-center gap-1.5">
                <span className={cn("size-1.5 rounded-full", flowColors[column.key])} />
                {column.label}
                <span className="font-medium text-foreground/80">
                  {column.count}
                </span>
              </span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-[10px] tabular-nums text-muted-foreground">
          <span className="font-medium text-foreground/80">
            {parents.length} задач
          </span>
          <span className="text-muted-foreground/40">·</span>
          <span className={cn(blockedCount > 0 && "text-accent-rose")}>
            {blockedCount} заблокировано
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:min-w-36 sm:flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Найти задачу, тег или ключ…"
              className="h-9 w-full rounded-lg border border-border bg-surface-2 pl-9 pr-3 text-xs text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-foreground/30"
            />
          </div>
          <select
            value={assignee}
            onChange={(event) => setAssignee(event.target.value)}
            className="h-9 w-full rounded-lg border border-border bg-surface-2 px-2.5 sm:w-auto text-xs text-foreground/90 outline-none transition focus:border-foreground/30"
          >
            {assigneeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setOnlyBlocked((current) => !current)}
            aria-pressed={onlyBlocked}
            className={cn(
              "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border px-3 sm:w-auto text-xs transition",
              onlyBlocked
                ? "border-accent-rose/30 bg-accent-rose/10 text-accent-rose"
                : "border-border bg-surface-2 text-muted-foreground hover:bg-surface-hover hover:text-foreground",
            )}
          >
            <AlertTriangle className="size-3.5" />
            Только заблокированные
            {blockedCount > 0 && (
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 font-mono text-[9px] tabular-nums",
                  onlyBlocked
                    ? "bg-accent-rose/15 text-accent-rose"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {blockedCount}
              </span>
            )}
          </button>
          {isFiltered && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setAssignee("all");
                setOnlyBlocked(false);
              }}
              className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-lg px-2 text-[10px] text-muted-foreground hover:bg-surface-hover hover:text-foreground sm:w-auto"
            >
              <X className="size-3" />
              Сбросить
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
          <Badge variant="emerald">
            <ShieldCheck className="size-3" />
            Guardrails ON
          </Badge>
          <span className="hidden xl:inline">
            drag & drop · блокеры проверяются до перехода в Done
          </span>
        </div>
      </div>

      <p className="text-xs text-muted-foreground sm:hidden">Листайте колонки →</p>
      <div className="nf-no-scrollbar flex snap-x snap-mandatory scroll-px-4 items-start gap-3 overflow-x-auto pb-3">
        {columns.map((column, columnIndex) => {
          const columnItems = filtered.filter(
            (node) => node.status === column.key,
          );
          const isOver = dragOver === column.key;
          return (
            <section
              key={column.key}
              aria-label={column.label}
              onDragOver={(event) => {
                event.preventDefault();
                setDragOver(column.key);
              }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(event) => {
                event.preventDefault();
                handleDrop(column.key);
              }}
              className={cn(
                "flex w-[280px] shrink-0 snap-start sm:w-[300px] flex-col rounded-xl border transition-colors",
                isOver
                  ? "border-foreground/20 bg-surface-2"
                  : "border-border bg-surface-2",
              )}
            >
              <div className="flex items-center gap-2.5 border-b border-border px-3 py-2.5">
                <span className="font-mono text-[9px] tabular-nums text-muted-foreground/50">
                  {String(columnIndex + 1).padStart(2, "0")}
                </span>
                <span className={cn("size-1.5 rounded-full", flowColors[column.key])} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-xs font-medium tracking-tight text-foreground">
                    {column.label}
                  </h2>
                  <p className="text-[9px] text-muted-foreground/70">
                    {column.hint}
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-md border px-1.5 py-0.5 font-mono text-[9px] tabular-nums",
                    "border-border bg-surface-2",
                    column.textClass,
                  )}
                >
                  {columnItems.length}
                </span>
              </div>

              <div className="flex min-h-[260px] flex-1 flex-col gap-2 p-2.5">
                {columnItems.map((node) => {
                  const value = values.get(node.id);
                  const subtasks = children.get(node.id) ?? [];
                  const progress = parentProgress(subtasks);
                  const blockers = getOpenBlockers(node.id, items, edges);
                  const isBlocked = blockers.length > 0;
                  const isDragged = draggedId === node.id;

                  return (
                    <article
                      key={node.id}
                      draggable
                      onClick={event => {
                        if (!(event.target as Element).closest("button,details")) setDrawer({ id: node.id });
                      }}
                      onDragStart={(event) => {
                        setDraggedId(node.id);
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", node.id);
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOver(null);
                      }}
                      className={cn(
                        "nf-work-card group relative cursor-grab overflow-hidden rounded-lg border border-border bg-card p-2.5 tracking-tight transition-opacity active:cursor-grabbing",
                        isDragged && "opacity-40",
                        isBlocked && "border-accent-rose/25",
                      )}
                    >
                      {isBlocked && (
                        <span
                          aria-hidden
                          className="absolute inset-y-0 left-0 w-[2.5px] bg-accent-rose/80"
                        />
                      )}

                      <div className="flex items-center gap-1.5">
                        <GripVertical className="size-3 shrink-0 text-muted-foreground/30 transition group-hover:text-muted-foreground/60" />
                        <span className="font-mono text-[9px] tabular-nums text-muted-foreground">
                          {node.key}
                        </span>
                        <span
                          className={cn(
                            "ml-auto inline-flex items-center gap-1 rounded-md bg-surface-2 px-1.5 py-0.5 text-[9px] font-medium",
                            priorityMeta[node.priority].className,
                          )}
                        >
                          <span className="size-1 rounded-full bg-current opacity-80" />
                          {priorityMeta[node.priority].label}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCapsule(node)}
                          title="Скопировать контекстную капсулу"
                          aria-label={`Скопировать контекстную капсулу ${node.key}`}
                          className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground/70 transition hover:bg-surface-hover hover:text-muted-foreground"
                        >
                          {copiedId === node.id ? (
                            <Check className="size-3 text-accent-emerald" />
                          ) : (
                            <Copy className="size-3" />
                          )}
                        </button>
                      </div>

                      <h3 className="mt-1.5 text-[12px] font-medium leading-5 tracking-[-0.01em] text-foreground">
                        <button className="text-left hover:underline" onClick={() => setDrawer({ id: node.id })}>{node.title}</button>
                      </h3>

                      {node.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {node.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="rounded border border-border bg-surface-2 px-1.5 py-0.5 text-[8px] text-muted-foreground"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {isBlocked && (
                        <div className="mt-2 flex items-start gap-1.5 rounded-md border border-accent-rose/20 bg-accent-rose/[0.06] px-2 py-1.5 text-[9px] leading-4 text-accent-rose">
                          <AlertTriangle className="mt-0.5 size-3 shrink-0" />
                          <span>
                            Блокер:{" "}
                            {blockers.map((blocker) => blocker.key).join(", ")}
                          </span>
                        </div>
                      )}

                      {progress.total > 0 && <div className="mt-2 space-y-2 text-[11px]">
                        <details>
                          <summary className="cursor-pointer">Подзадачи · {progress.done}/{progress.total}</summary>
                          {subtasks.map(t => <p className="mt-1 text-muted-foreground" key={t.id}>{t.status === "done" ? "✓" : "·"} {t.key} {t.title}</p>)}
                        </details>
                        <Progress value={progress.percent} className="h-1" />
                      </div>}
                      <button onClick={() => setDrawer({ id: node.id, add: true })} className="mt-2 flex items-center gap-1 rounded-lg text-[11px] text-muted-foreground hover:text-foreground"><Plus className="size-3" />Добавить подзадачу</button>
                      {!progress.total && node.progress > 0 && node.status !== "done" && (
                        <div className="mt-2.5">
                          <Progress
                            value={node.progress}
                            className="h-1"
                            barClassName={isBlocked ? "bg-accent-rose/80" : undefined}
                          />
                        </div>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 border-t border-border pt-2">
                        <div className="flex items-center gap-2 text-[9px] tabular-nums text-muted-foreground/70">
                          {node.git && node.git.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <GitBranch className="size-3" />
                              {node.git.length}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="size-3" />
                            {node.comments}
                          </span>
                          {node.aiGenerated && (
                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                              <Sparkles className="size-3" />
                              AI
                            </span>
                          )}
                        </div>
                        {value && (
                          <Badge variant={value.kind === "money" ? "emerald" : "violet"} className="whitespace-nowrap text-[10px]">
                            {value.kind === "money" ? rubles(value.amount) : `+${value.amount} реп`}
                          </Badge>
                        )}
                        {node.assignee ? (
                          <Avatar person={node.assignee} size="sm" />
                        ) : (
                          <span className="flex size-6 items-center justify-center rounded border border-dashed border-border text-[8px] text-muted-foreground/70">
                            +
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}

                {columnItems.length === 0 && (
                  <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border px-3 py-8 text-center text-[10px] text-muted-foreground/70">
                    {isFiltered
                      ? "Ничего не найдено"
                      : "Перетащите задачу сюда"}
                  </div>
                )}
              </div>

              <div className="border-t border-border p-2">
                {addingColumn === column.key ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      addTask(column.key);
                    }}
                    className="space-y-1.5"
                  >
                    <input
                      autoFocus
                      value={newTitle}
                      onChange={(event) => setNewTitle(event.target.value)}
                      placeholder="Название задачи…"
                      className="h-8 w-full rounded-lg border border-foreground/20 bg-card px-2.5 text-[11px] text-foreground outline-none placeholder:text-muted-foreground/70 focus:border-foreground/30"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="submit"
                        className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-md bg-primary text-[10px] font-medium text-primary-foreground transition hover:bg-primary-hover"
                      >
                        <Plus className="size-3" />
                        Создать
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingColumn(null);
                          setNewTitle("");
                        }}
                        aria-label="Отменить добавление"
                        className="flex size-7 items-center justify-center rounded-md border border-border text-muted-foreground transition hover:bg-surface-hover hover:text-foreground"
                      >
                        <X className="size-3" />
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingColumn(column.key);
                      setNewTitle("");
                    }}
                    className="flex h-8 w-full items-center gap-1.5 rounded-lg px-2 text-[10px] text-muted-foreground transition hover:bg-surface-hover hover:text-foreground"
                  >
                    <Plus className="size-3" />
                    Добавить задачу
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {selected && <NodeDrawer key={selected.id} node={selected} add={drawer?.add} subtasks={children.get(selected.id) ?? []}
        nodes={plan ? items : [...items, ...demoNodes.filter(n => !items.some(t => t.id === n.id))]} edges={edges}
        findings={(plan ? plan.inspection?.findings ?? [] : demoBlueprint.findings).filter(f => f.nodeKey === selected.key || selected.id === `finding-${f.id}`)}
        onAdd={title => addChild(selected, title)} onClose={() => setDrawer(null)}
        onEdit={content => saveTasks(items.map(t => t.id === selected.id ? { ...t, content } : t))} />}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-5 right-5 z-[70] flex max-w-sm items-start gap-2.5 rounded-xl border border-border bg-popover px-4 py-3 text-xs text-popover-foreground shadow-lg backdrop-blur-xl sm:left-auto"
        >
          {toast.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent-emerald" />
          ) : toast.tone === "error" ? (
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent-rose" />
          ) : (
            <Sparkles className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          )}
          <span className="leading-5">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Закрыть уведомление"
            className="ml-1 text-muted-foreground transition hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
