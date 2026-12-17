"use client";

import {
  AlertTriangle,
  BrainCircuit,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Layers,
  Loader2,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  XCircle,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  demoAiRuns,
  demoEdges,
  demoNodes,
  getBlockingTargets,
  getNodeNeighbors,
  getOpenBlockers,
  getRelatedEdges,
  relationLabels,
  statusLabels,
  typeLabels,
  type DemoAiRun,
  type DemoNode,
} from "@/lib/demo/data";
import { useOnboarding } from "@/lib/onboarding/store";
import { openDeployGate } from "@/components/onboarding/deploy-gate";
import { cn } from "@/lib/utils";

type IncludeKey = "docs" | "git" | "blockers" | "related" | "history";
type ModelKey = "fast" | "deep";

type CapsuleItem = {
  id: string;
  key: string;
  title: string;
  label: string;
  tone: "cyan" | "violet" | "amber" | "rose" | "slate" | "emerald";
};

type AnalysisResult = {
  title: string;
  summary: string;
  risk: string;
  actions: string[];
  evidence: string[];
};

const includeOptions: {
  key: IncludeKey;
  label: string;
  hint: string;
}[] = [
  { key: "blockers", label: "Блокеры и зависимости", hint: "blocks-связи" },
  { key: "docs", label: "Документы и ADR", hint: "documented_in" },
  { key: "git", label: "Git-ссылки", hint: "ветки, коммиты, MR" },
  { key: "related", label: "Соседние узлы", hint: "relates_to и другие" },
  { key: "history", label: "История ревизий", hint: "последние изменения" },
];

const defaultIncludes: Record<IncludeKey, boolean> = {
  docs: true,
  git: true,
  blockers: true,
  related: true,
  history: false,
};

const includedTone: Record<
  CapsuleItem["tone"],
  { dot: string; badge: "cyan" | "violet" | "amber" | "rose" | "slate" | "emerald" }
> = {
  cyan: { dot: "bg-accent-cyan", badge: "cyan" },
  violet: { dot: "bg-accent-violet", badge: "violet" },
  amber: { dot: "bg-accent-amber", badge: "amber" },
  rose: { dot: "bg-accent-rose", badge: "rose" },
  slate: { dot: "bg-muted-foreground", badge: "slate" },
  emerald: { dot: "bg-accent-emerald", badge: "emerald" },
};

const taskTypes = ["task", "bug", "story"];

function initialTask(input: string | undefined, tasks: DemoNode[]) {
  const found = input ? tasks.find((node) => node.key === input) : undefined;
  return found && taskTypes.includes(found.type) ? found : tasks[0];
}

function buildAnalysis(
  node: DemoNode,
  blockers: DemoNode[],
  docs: DemoNode[],
  targets: DemoNode[],
): AnalysisResult {
  const risk = blockers.length
    ? `Задача заблокирована: ${blockers
        .map((blocker) => `${blocker.key} (${statusLabels[blocker.status]})`)
        .join(", ")}. Перевод в done запрещён guardrail.`
    : targets.length
      ? `Блокеров нет, но от завершения зависят ${targets
          .map((target) => target.key)
          .join(", ")}. Проверьте, что изменения не ломают их.`
      : "Открытых блокеров нет. Основной риск — неполный контекст: проверьте Git-ссылки и решения в документах.";

  const actions: string[] = [];

  if (blockers.length > 0) {
    actions.push(
      `Сначала закрыть ${blockers[0].key}: ${blockers[0].title}. Это разблокирует ${targets.map((target) => target.key).join(", ") || "следующие шаги"}.`,
    );
  }

  if (docs.length > 0) {
    actions.push(
      `Сверить решение с ${docs[0].key} — «${docs[0].title}»: там зафиксированы инварианты.`,
    );
  }

  if (node.git && node.git.length > 0) {
    actions.push(
      `Проверить изменения в ${node.git[0].label} и привязать коммит по ключу ${node.key}.`,
    );
  }

  if (node.status === "review") {
    actions.push(
      "Запросить ревью: AI уже собрал доказательства и может приложить их к карточке.",
    );
  } else if (node.status !== "done") {
    actions.push(
      `Собрать контекстную капсулу для следующего шага и обновить статус ${node.key}.`,
    );
  }

  return {
    title: `План действий для ${node.key}`,
    summary: `${node.title}. ${node.summary}`,
    risk,
    actions: actions.slice(0, 4),
    evidence: [
      node.key,
      ...blockers.map((blocker) => blocker.key),
      ...docs.map((doc) => doc.key),
      ...targets.map((target) => target.key),
    ],
  };
}

export function BrainClient({ initialTaskKey }: { initialTaskKey?: string }) {
  const { plan } = useOnboarding();
  const allNodes = plan?.tasks ?? demoNodes;
  const allEdges = plan?.edges ?? demoEdges;
  const tasks = allNodes.filter((node) => taskTypes.includes(node.type));

  const [selectedId, setSelectedId] = useState(
    () => initialTask(initialTaskKey, tasks).id,
  );
  const [taskQuery, setTaskQuery] = useState("");
  const [includes, setIncludes] =
    useState<Record<IncludeKey, boolean>>(defaultIncludes);
  const [depth, setDepth] = useState<1 | 2>(1);
  const [model, setModel] = useState<ModelKey>("fast");
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{
    taskKey: string;
    data: AnalysisResult;
  } | null>(null);
  const [runs, setRuns] = useState<DemoAiRun[]>(() => demoAiRuns);

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  const findById = (id: string) => allNodes.find((node) => node.id === id);
  const selected = findById(selectedId) ?? tasks[0];
  const neighbors = useMemo(
    () => getNodeNeighbors(selected.id, allEdges),
    [allEdges, selected.id],
  );
  const neighborNodes = allNodes.filter((node) => neighbors.has(node.id));
  const blockers = getOpenBlockers(selected.id, allNodes, allEdges);
  const targets = getBlockingTargets(selected.id, allNodes, allEdges);
  const docs = neighborNodes.filter((node) => node.type === "doc");
  const gitNodes = neighborNodes.filter((node) =>
    ["commit", "merge_request"].includes(node.type),
  );
  const relatedNodes = neighborNodes.filter(
    (node) =>
      !docs.some((doc) => doc.id === node.id) &&
      !gitNodes.some((gitNode) => gitNode.id === node.id) &&
      !blockers.some((blocker) => blocker.id === node.id) &&
      !targets.some((target) => target.id === node.id),
  );

  const contextItems = useMemo(() => {
    const items: CapsuleItem[] = [
      {
        id: selected.id,
        key: selected.key,
        title: selected.title,
        label: typeLabels[selected.type],
        tone: "cyan",
      },
    ];

    if (includes.blockers) {
      for (const node of blockers) {
        items.push({
          id: `blocker-${node.id}`,
          key: node.key,
          title: node.title,
          label: "Блокер",
          tone: "rose",
        });
      }

      for (const node of targets) {
        items.push({
          id: `target-${node.id}`,
          key: node.key,
          title: node.title,
          label: "Блокируется",
          tone: "amber",
        });
      }
    }

    if (includes.docs) {
      for (const doc of docs) {
        items.push({
          id: `doc-${doc.id}`,
          key: doc.key,
          title: doc.title,
          label: typeLabels[doc.type],
          tone: "violet",
        });
      }
    }

    if (includes.git) {
      for (const link of selected.git ?? []) {
        items.push({
          id: `git-${link.label}`,
          key: link.label,
          title:
            link.type === "commit"
              ? "Коммит"
              : link.type === "branch"
                ? "Ветка"
                : "Merge request",
          label: "Git",
          tone: "amber",
        });
      }

      for (const node of gitNodes) {
        items.push({
          id: `git-node-${node.id}`,
          key: node.key,
          title: node.title,
          label: typeLabels[node.type],
          tone: "emerald",
        });
      }
    }

    if (includes.related) {
      for (const node of relatedNodes) {
        const edge = getRelatedEdges(selected.id, allEdges).find(
          (item) =>
            item.sourceId === node.id || item.targetId === node.id,
        );
        items.push({
          id: `related-${node.id}`,
          key: node.key,
          title: node.title,
          label: edge ? relationLabels[edge.relation] : "Связь",
          tone: "slate",
        });
      }
    }

    if (includes.history) {
      items.push({
        id: "history",
        key: "rev",
        title: `История ревизий ${selected.key} · 3 версии`,
        label: "Ревизии",
        tone: "emerald",
      });
    }

    return items;
  }, [
    allEdges,
    blockers,
    docs,
    gitNodes,
    includes,
    relatedNodes,
    selected,
    targets,
  ]);

  const tokens = Math.round(
    (340 +
      contextItems.length * 315 +
      depth * 180 +
      (includes.history ? 320 : 0) +
      (model === "deep" ? 640 : 0)) /
      10,
  ) * 10;

  const capsuleText = useMemo(() => {
    const lines = [
      `# Контекстная капсула · ${selected.key}`,
      `Задача: ${selected.title}`,
      `Тип: ${typeLabels[selected.type]} · Статус: ${statusLabels[selected.status]}`,
      "",
      selected.summary,
      "",
    ];

    const sections: string[] = [];
    if (includes.blockers) {
      sections.push(
        `Блокеры: ${blockers.map((node) => node.key).join(", ") || "нет"}`,
      );
      sections.push(
        `Зависят от задачи: ${targets.map((node) => node.key).join(", ") || "нет"}`,
      );
    }
    if (includes.docs) {
      sections.push(
        `Документы: ${docs.map((node) => `${node.key} «${node.title}»`).join("; ") || "нет"}`,
      );
    }
    if (includes.git) {
      sections.push(
        `Git: ${selected.git?.map((link) => link.label).join(", ") || "нет"}`,
      );
    }
    if (includes.related) {
      sections.push(
        `Связанные узлы: ${relatedNodes.map((node) => `${node.key} «${node.title}»`).join("; ") || "нет"}`,
      );
    }
    if (includes.history) {
      sections.push("История: 3 ревизии, последняя — 34 минуты назад");
    }

    return [
      ...lines,
      ...sections.map((section) => `- ${section}`),
      "",
      `# Собрано NodiFly · глубина ${depth} · модель ${model === "deep" ? "pro" : "mini"}`,
    ].join("\n");
  }, [
    blockers,
    depth,
    docs,
    includes,
    model,
    relatedNodes,
    selected,
    targets,
  ]);

  const filteredTasks = tasks.filter((node) =>
    `${node.key} ${node.title}`
      .toLowerCase()
      .includes(taskQuery.trim().toLowerCase()),
  );

  async function copyCapsule() {
    try {
      await navigator.clipboard.writeText(capsuleText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function runAnalysis() {
    if (running) return;
    if (!plan) return openDeployGate();

    setRunning(true);
    setResult(null);

    const snapshot = {
      taskKey: selected.key,
      data: buildAnalysis(
        selected,
        blockers,
        docs,
        targets,
      ),
    };

    await new Promise((resolve) => window.setTimeout(resolve, 1200));

    setResult(snapshot);
    setRunning(false);

    setRuns((current) => [
      {
        id: `local-${Date.now()}`,
        kind: "analyze_task",
        label: `Разбор ${snapshot.taskKey}`,
        model: model === "deep" ? "gpt-4.1" : "gpt-4.1-mini",
        status: "succeeded",
        taskKey: snapshot.taskKey,
        tokensIn: tokens,
        tokensOut: 480,
        costUsd: model === "deep" ? 0.04 : 0.01,
        time: "только что",
      },
      ...current,
    ]);
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="space-y-4">
        <section className="rounded-2xl border border-border bg-card/50 p-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-medium text-foreground">
              <Target className="size-3.5 text-accent-cyan" />
              Задача для разбора
            </h2>
            <span className="text-[10px] text-muted-foreground/70">{tasks.length} задач</span>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={taskQuery}
              onChange={(event) => setTaskQuery(event.target.value)}
              placeholder="Найти задачу…"
              className="h-8 w-full rounded-lg border border-border bg-muted/30 pl-8 pr-2.5 text-[11px] text-foreground outline-none placeholder:text-muted-foreground/70 focus:border-accent-cyan/40"
            />
          </div>

          <div className="mt-2 max-h-[280px] sm:max-h-[330px] space-y-1 overflow-y-auto pr-1">
            {filteredTasks.map((node) => {
              const active = node.id === selectedId;
              const blocked = getOpenBlockers(node.id, allNodes, allEdges).length > 0;

              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(node.id);
                    setResult(null);
                  }}
                  className={cn(
                    "w-full rounded-xl border p-2.5 text-left transition",
                    active
                      ? "border-accent-cyan/30 bg-accent-cyan/[0.07]"
                      : "border-transparent hover:border-border hover:bg-muted/40",
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[9px] text-muted-foreground">
                      {node.key}
                    </span>
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        node.status === "done"
                          ? "bg-accent-emerald"
                          : node.status === "in_progress"
                            ? "bg-accent-amber"
                            : node.status === "review"
                              ? "bg-accent-violet"
                              : "bg-muted-foreground",
                      )}
                    />
                    <span className="text-[9px] text-muted-foreground/70">
                      {statusLabels[node.status]}
                    </span>
                    {blocked && (
                      <span className="ml-auto inline-flex items-center gap-0.5 text-[9px] text-accent-rose">
                        <AlertTriangle className="size-2.5" />
                        blocked
                      </span>
                    )}
                  </div>
                  <p
                    className={cn(
                      "mt-1 line-clamp-2 text-[11px] leading-4",
                      active ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {node.title}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card/50 p-4">
          <h2 className="flex items-center gap-2 text-xs font-medium text-foreground">
            <Layers className="size-3.5 text-accent-violet" />
            Параметры контекста
          </h2>

          <p className="mt-3 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">
            Глубина подграфа
          </p>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {([1, 2] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setDepth(value)}
                className={cn(
                  "h-8 rounded-lg border text-[10px] transition",
                  depth === value
                    ? "border-accent-cyan/30 bg-accent-cyan/10 text-accent-cyan"
                    : "border-border bg-muted/20 text-muted-foreground hover:text-foreground",
                )}
              >
                {value === 1 ? "1 шаг" : "2 шага"}
              </button>
            ))}
          </div>

          <p className="mt-4 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">
            Модель
          </p>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setModel("fast")}
              className={cn(
                "rounded-lg border px-2 py-2 text-left transition",
                model === "fast"
                  ? "border-accent-cyan/30 bg-accent-cyan/[0.07]"
                  : "border-border bg-muted/20 hover:border-border",
              )}
            >
              <span
                className={cn(
                  "block text-[10px] font-medium",
                  model === "fast" ? "text-accent-cyan" : "text-foreground/90",
                )}
              >
                mini
              </span>
              <span className="block text-[9px] text-muted-foreground/70">
                быстро и дёшево
              </span>
            </button>
            <button
              type="button"
              onClick={() => setModel("deep")}
              className={cn(
                "rounded-lg border px-2 py-2 text-left transition",
                model === "deep"
                  ? "border-accent-violet/30 bg-accent-violet/[0.07]"
                  : "border-border bg-muted/20 hover:border-border",
              )}
            >
              <span
                className={cn(
                  "block text-[10px] font-medium",
                  model === "deep" ? "text-accent-violet" : "text-foreground/90",
                )}
              >
                pro
              </span>
              <span className="block text-[9px] text-muted-foreground/70">
                глубокий разбор
              </span>
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-accent-emerald/15 bg-accent-emerald/[0.03] p-4">
          <h2 className="flex items-center gap-2 text-xs font-medium text-accent-emerald">
            <ShieldCheck className="size-3.5 text-accent-emerald" />
            Чего AI не может
          </h2>
          <ul className="mt-3 space-y-2 text-[10px] leading-4 text-muted-foreground">
            {[
              "Завершить задачу с открытым блокером",
              "Создать цикл в blocks или parent_id",
              "Связать узлы из разных проектов",
              "Ответить без ссылки на доказательство",
            ].map((rule) => (
              <li key={rule} className="flex items-start gap-2">
                <span className="mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-full bg-accent-emerald/15 text-[8px] text-accent-emerald">
                  ✓
                </span>
                {rule}
              </li>
            ))}
          </ul>
          <p className="mt-3 rounded-lg border border-border bg-background/40 px-2.5 py-2 font-mono text-[9px] leading-4 text-accent-emerald/60">
            pgflow + guardrails trigger
          </p>
        </section>
      </aside>

      <div className="min-w-0 space-y-4">
        <section className="rounded-2xl border border-border bg-card/50">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Sparkles className="size-4 text-accent-violet" />
                Контекстная капсула
                <span className="rounded-full border border-border bg-muted/30 px-2 py-0.5 font-mono text-[9px] text-muted-foreground">
                  ~{tokens} токенов
                </span>
              </h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Компактный подграф вместо простыни из чатов и файлов
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="cyan">
                <Zap className="size-3" />
                {contextItems.length} источников
              </Badge>
              <Badge variant="violet">{selected.key}</Badge>
            </div>
          </div>

          <div className="p-4">
            <div className="flex flex-wrap gap-1.5">
              {includeOptions.map((option) => {
                const active = includes[option.key];
                return (
                  <button
                    key={option.key}
                    type="button"
                    title={option.hint}
                    onClick={() =>
                      setIncludes((current) => ({
                        ...current,
                        [option.key]: !current[option.key],
                      }))
                    }
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] transition",
                      active
                        ? "border-accent-cyan/25 bg-accent-cyan/[0.08] text-accent-cyan"
                        : "border-border bg-muted/20 text-muted-foreground/70 line-through",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-3 items-center justify-center rounded-sm border",
                        active
                          ? "border-accent-cyan/50 bg-accent-cyan/20 text-accent-cyan"
                          : "border-border",
                      )}
                    >
                      {active && <Check className="size-2.5" />}
                    </span>
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {contextItems.map((item) => {
                const tone = includedTone[item.tone];
                return (
                  <span
                    key={item.id}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-border bg-muted/20 px-2.5 py-1.5 text-[10px]"
                    title={item.title}
                  >
                    <span className={cn("size-1.5 shrink-0 rounded-full", tone.dot)} />
                    <span className="shrink-0 font-mono text-muted-foreground">
                      {item.key}
                    </span>
                    <span className="truncate text-foreground/90">{item.title}</span>
                    <span className="shrink-0 text-[9px] text-muted-foreground/70">
                      {item.label}
                    </span>
                  </span>
                );
              })}
            </div>

            <pre className="mt-4 max-h-[230px] overflow-auto rounded-xl border border-border bg-muted/30 p-4 font-mono text-[10px] leading-5 text-muted-foreground">
              {capsuleText}
            </pre>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={runAnalysis}
                disabled={running}
                className="inline-flex h-10 w-full sm:w-auto sm:flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {running ? (
                  <>
                    <Loader2 className="size-4 motion-safe:animate-spin" />
                    AI собирает контекст и проверяет инварианты…
                  </>
                ) : (
                  <>
                    <Play className="size-3.5" />
                    Запустить AI-разбор · {model === "deep" ? "pro" : "mini"}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={copyCapsule}
                className="inline-flex h-10 w-full items-center sm:w-auto justify-center gap-2 rounded-xl border border-border bg-muted/30 px-4 text-xs text-foreground/90 transition hover:border-accent-cyan/30 hover:text-foreground"
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 text-accent-emerald" />
                    Скопировано
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    Копировать капсулу
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {(running || result) && (
          <section
            className={cn(
              "rounded-2xl border p-5",
              result
                ? "border-border bg-card/60"
                : "border-primary/20 bg-primary/[0.03]",
            )}
          >
            {running ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-accent-cyan">
                  <Loader2 className="size-4 motion-safe:animate-spin text-accent-cyan" />
                  Модель читает {contextItems.length} источников и проверяет
                  guardrails…
                </div>
                <div className="space-y-2">
                  <div className="h-2 w-3/4 motion-safe:animate-pulse rounded-full bg-muted/60" />
                  <div className="h-2 w-full motion-safe:animate-pulse rounded-full bg-muted/50" />
                  <div className="h-2 w-5/6 motion-safe:animate-pulse rounded-full bg-muted/50" />
                </div>
                <p className="font-mono text-[10px] text-muted-foreground/70">
                  kind: analyze_task · tokens_in: ~{tokens} · depth: {depth}
                </p>
              </div>
            ) : result ? (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <BrainCircuit className="size-4 text-accent-violet" />
                    {result.data.title}
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="violet">{result.taskKey}</Badge>
                    <Badge variant="emerald">
                      <CheckCircle2 className="size-3" />
                      разбор готов
                    </Badge>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-5 text-foreground/90">
                  {result.data.summary}
                </p>

                <div
                  className={cn(
                    "mt-4 flex items-start gap-2.5 rounded-xl border p-3 text-[11px] leading-5",
                    result.data.risk.startsWith("Задача заблокирована")
                      ? "border-accent-rose/20 bg-accent-rose/[0.05] text-accent-rose/80"
                      : "border-accent-amber/20 bg-accent-amber/[0.05] text-accent-amber/80",
                  )}
                >
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    <span className="font-medium">Риск: </span>
                    {result.data.risk}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_auto]">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Предлагаемые шаги
                    </p>
                    <ol className="mt-2 space-y-2">
                      {result.data.actions.map((action, index) => (
                        <li
                          key={action}
                          className="flex items-start gap-2.5 text-[11px] leading-5 text-foreground/90"
                        >
                          <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-accent-violet/25 bg-accent-violet/10 font-mono text-[8px] text-accent-violet">
                            {index + 1}
                          </span>
                          {action}
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="rounded-xl border border-border bg-background/40 p-3 lg:min-w-[180px]">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Доказательства
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {Array.from(new Set(result.data.evidence)).map((key) => (
                        <span
                          key={key}
                          className="rounded-md border border-border bg-muted/30 px-2 py-1 font-mono text-[9px] text-accent-cyan"
                        >
                          {key}
                        </span>
                      ))}
                    </div>
                    <p className="mt-3 text-[9px] leading-4 text-muted-foreground/70">
                      Каждый вывод опирается на узел графа, а не на фантазию
                      модели.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </section>
        )}

        <section className="rounded-2xl border border-border bg-card/50 p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Clock className="size-4 text-accent-cyan" />
              AI-прогоны
              <span className="font-mono text-[10px] text-muted-foreground/70">
                {runs.length}
              </span>
            </h2>
            <span className="hidden text-[10px] text-muted-foreground/70 sm:inline">
              input_context → pgflow → ai_runs
            </span>
          </div>

          <div className="mt-4 space-y-2">
            {runs.map((run) => (
              <div
                key={run.id}
                className="flex flex-col gap-2 rounded-xl border border-border bg-muted/20 p-3 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg border",
                      run.status === "running"
                        ? "border-accent-amber/20 bg-accent-amber/10 text-accent-amber"
                        : run.status === "failed"
                          ? "border-accent-rose/20 bg-accent-rose/10 text-accent-rose"
                          : "border-accent-emerald/20 bg-accent-emerald/10 text-accent-emerald",
                    )}
                  >
                    {run.status === "running" ? (
                      <Loader2 className="size-3.5 motion-safe:animate-spin" />
                    ) : run.status === "failed" ? (
                      <XCircle className="size-3.5" />
                    ) : (
                      <CheckCircle2 className="size-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-xs font-medium text-foreground">
                        {run.label}
                      </p>
                      <span className="font-mono text-[9px] text-muted-foreground/70">
                        {run.kind}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                      {run.taskKey} · {run.model} · {run.time}
                      {run.status === "succeeded" &&
                        ` · ${run.tokensIn.toLocaleString("ru-RU")} in / ${run.tokensOut.toLocaleString("ru-RU")} out · $${run.costUsd}`}
                    </p>
                    {run.error && (
                      <p className="mt-1 text-[10px] text-accent-rose">
                        {run.error}
                      </p>
                    )}
                    {run.status === "running" && run.progress != null && (
                      <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted/60">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${run.progress}%` }}
                        />
                      </div>
                    )}
                  </div>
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
                  {run.status}
                </Badge>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
