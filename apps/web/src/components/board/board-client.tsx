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
  demoColumns,
  demoNodes,
  demoPeople,
  getOpenBlockers,
  priorityMeta,
  statusLabels,
  type DemoNode,
  type DemoStatus,
} from "@/lib/demo/data";
import { cn } from "@/lib/utils";

const assigneeOptions = [
  { value: "all", label: "Все участники" },
  { value: "alex", label: "Алексей" },
  { value: "mira", label: "Мира" },
  { value: "oleg", label: "Олег" },
  { value: "none", label: "Без исполнителя" },
];

type Toast = {
  message: string;
  tone: "success" | "error" | "info";
};

export function BoardClient() {
  const [items, setItems] = useState<DemoNode[]>(() =>
    demoNodes.filter((node) =>
      ["task", "bug", "story"].includes(node.type),
    ),
  );
  const [query, setQuery] = useState("");
  const [assignee, setAssignee] = useState("all");
  const [onlyBlocked, setOnlyBlocked] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<DemoStatus | null>(null);
  const [addingColumn, setAddingColumn] = useState<DemoStatus | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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

    return items.filter((node) => {
      const matchesQuery =
        !normalized ||
        `${node.key} ${node.title} ${node.tags.join(" ")}`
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
        !onlyBlocked || getOpenBlockers(node.id, items).length > 0;

      return matchesQuery && matchesAssignee && matchesBlocked;
    });
  }, [assignee, items, onlyBlocked, query]);

  const blockedCount = items.filter(
    (node) => getOpenBlockers(node.id, items).length > 0,
  ).length;

  function moveNode(nodeId: string, nextStatus: DemoStatus) {
    const node = items.find((item) => item.id === nodeId);
    if (!node || node.status === nextStatus) return;

    if (nextStatus === "done") {
      const blockers = getOpenBlockers(node.id, items);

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

    setItems((current) =>
      current.map((item) =>
        item.id === nodeId
          ? {
              ...item,
              status: nextStatus,
              progress:
                nextStatus === "done"
                  ? 100
                  : nextStatus === "in_progress"
                    ? Math.max(item.progress, 20)
                    : item.progress,
              updatedAt: "только что",
            }
          : item,
      ),
    );

    setToast({
      tone: "success",
      message: `${node.key} → ${statusLabels[nextStatus]}. Изменение уйдёт в project:brain.`,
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

    const nextNumber =
      Math.max(...items.map((item) => item.number), 0) + 1;

    const node: DemoNode = {
      id: `new-${Date.now()}`,
      key: `BRAIN-${nextNumber}`,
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

    setItems((current) => [...current, node]);
    setNewTitle("");
    setAddingColumn(null);
    setToast({
      tone: "info",
      message: `${node.key} создана. AI-диспетчер предложит блокеры и связи.`,
    });
  }

  async function copyCapsule(node: DemoNode) {
    const blockers = getOpenBlockers(node.id, items);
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
      "Контекст собран Project Brain из подграфа задачи.",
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
    <div className="mt-6 space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Найти задачу, тег или ключ…"
              className="h-9 w-full rounded-lg border border-white/10 bg-white/[0.03] pl-9 pr-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400/40"
            />
          </div>
          <select
            value={assignee}
            onChange={(event) => setAssignee(event.target.value)}
            className="h-9 rounded-lg border border-white/10 bg-[#0a0f18] px-2.5 text-xs text-slate-300 outline-none focus:border-cyan-400/40"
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
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs transition",
              onlyBlocked
                ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
                : "border-white/10 bg-white/[0.02] text-slate-400 hover:bg-white/5 hover:text-white",
            )}
          >
            <AlertTriangle className="size-3.5" />
            Только заблокированные
            {blockedCount > 0 && (
              <span className="rounded-full bg-rose-400/15 px-1.5 py-0.5 text-[9px] text-rose-200">
                {blockedCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
          <Badge variant="emerald">
            <ShieldCheck className="size-3" />
            Guardrails ON
          </Badge>
          <span className="hidden sm:inline">
            drag & drop · блокеры проверяются до перехода в Done
          </span>
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2">
        {demoColumns.map((column) => {
          const columnItems = filtered.filter(
            (node) => node.status === column.key,
          );
          const isOver = dragOver === column.key;

          return (
            <section
              key={column.key}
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
                "flex w-[286px] shrink-0 flex-col rounded-2xl border bg-white/[0.02] transition",
                isOver
                  ? "border-cyan-400/40 bg-cyan-400/[0.05]"
                  : "border-white/[0.07]",
              )}
            >
              <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-3">
                <span className={cn("size-2 rounded-full", column.dotClass)} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-xs font-medium text-slate-200">
                    {column.label}
                  </h2>
                  <p className="text-[9px] text-slate-600">{column.hint}</p>
                </div>
                <span
                  className={cn(
                    "rounded-full border px-1.5 py-0.5 text-[9px]",
                    column.borderClass,
                    column.softClass,
                    column.textClass,
                  )}
                >
                  {columnItems.length}
                </span>
              </div>

              <div className="flex min-h-[240px] flex-1 flex-col gap-2 p-2">
                {columnItems.map((node) => {
                  const blockers = getOpenBlockers(node.id, items);
                  const isBlocked = blockers.length > 0;
                  const isDragged = draggedId === node.id;

                  return (
                    <article
                      key={node.id}
                      draggable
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
                        "group cursor-grab rounded-xl border border-white/[0.08] bg-[#0a0f18]/80 p-3 transition hover:border-white/20 hover:bg-[#0c121c] active:cursor-grabbing",
                        isDragged && "opacity-40",
                        isBlocked && "border-rose-400/20",
                      )}
                    >
                      <div className="flex items-center gap-1.5">
                        <GripVertical className="size-3 text-slate-700" />
                        <span className="font-mono text-[9px] text-slate-500">
                          {node.key}
                        </span>
                        <span
                          className={cn(
                            "ml-auto text-[9px]",
                            priorityMeta[node.priority].className,
                          )}
                        >
                          {priorityMeta[node.priority].label}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCapsule(node)}
                          title="Скопировать контекстную капсулу"
                          className="flex size-6 items-center justify-center rounded-md text-slate-600 transition hover:bg-white/5 hover:text-cyan-300"
                        >
                          {copiedId === node.id ? (
                            <Check className="size-3 text-emerald-300" />
                          ) : (
                            <Copy className="size-3" />
                          )}
                        </button>
                      </div>

                      <h3 className="mt-1.5 text-[12px] font-medium leading-5 text-slate-200 group-hover:text-white">
                        {node.title}
                      </h3>

                      {node.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {node.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="rounded border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 text-[8px] text-slate-500"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {isBlocked && (
                        <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-rose-400/15 bg-rose-400/[0.06] px-2 py-1.5 text-[9px] leading-4 text-rose-200/90">
                          <AlertTriangle className="mt-0.5 size-3 shrink-0" />
                          <span>
                            Блокер:{" "}
                            {blockers.map((blocker) => blocker.key).join(", ")}
                          </span>
                        </div>
                      )}

                      {node.progress > 0 && node.status !== "done" && (
                        <div className="mt-2">
                          <Progress
                            value={node.progress}
                            barClassName={
                              isBlocked
                                ? "from-rose-400 to-amber-300"
                                : undefined
                            }
                          />
                        </div>
                      )}

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-[9px] text-slate-600">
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
                            <span className="inline-flex items-center gap-1 text-violet-300">
                              <Sparkles className="size-3" />
                              AI
                            </span>
                          )}
                        </div>
                        {node.assignee ? (
                          <Avatar person={node.assignee} size="sm" />
                        ) : (
                          <span className="flex size-6 items-center justify-center rounded-full border border-dashed border-white/15 text-[8px] text-slate-600">
                            +
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}

                {columnItems.length === 0 && (
                  <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-white/[0.07] px-3 py-8 text-center text-[10px] text-slate-600">
                    {query || onlyBlocked || assignee !== "all"
                      ? "Ничего не найдено"
                      : "Перетащите задачу сюда"}
                  </div>
                )}
              </div>

              <div className="border-t border-white/[0.06] p-2">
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
                      className="h-8 w-full rounded-lg border border-cyan-400/30 bg-white/[0.04] px-2.5 text-[11px] text-white outline-none placeholder:text-slate-600"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="submit"
                        className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-md bg-cyan-400 text-[10px] font-semibold text-slate-950"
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
                        className="flex size-7 items-center justify-center rounded-md border border-white/10 text-slate-500 hover:text-white"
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
                    className="flex h-8 w-full items-center gap-1.5 rounded-lg px-2 text-[10px] text-slate-500 transition hover:bg-white/[0.04] hover:text-slate-200"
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

      {toast && (
        <div
          role="status"
          className={cn(
            "fixed bottom-5 right-5 z-[70] flex max-w-sm items-start gap-2.5 rounded-xl border px-4 py-3 text-xs shadow-2xl backdrop-blur-xl",
            toast.tone === "success" &&
              "border-emerald-400/25 bg-emerald-950/90 text-emerald-100",
            toast.tone === "error" &&
              "border-rose-400/25 bg-rose-950/90 text-rose-100",
            toast.tone === "info" &&
              "border-cyan-400/25 bg-cyan-950/90 text-cyan-100",
          )}
        >
          {toast.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300" />
          ) : toast.tone === "error" ? (
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-300" />
          ) : (
            <Sparkles className="mt-0.5 size-4 shrink-0 text-cyan-300" />
          )}
          <span className="leading-5">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 text-slate-500 hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
