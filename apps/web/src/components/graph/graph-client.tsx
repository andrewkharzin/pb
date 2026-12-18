"use client";

import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  FileText,
  GitBranch,
  GitCommitHorizontal,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { buildAgentModel } from "@/lib/agents/model";
import { Badge } from "@/components/ui/badge";
import {
  demoEdges,
  demoNodes,
  demoProject,
  getOpenBlockers,
  getRelatedEdges,
  graphPositions,
  relationLabels,
  statusLabels,
  typeLabels as demoTypeLabels,
  type DemoEdge,
  type DemoEdgeRelation,
  type DemoNode,
} from "@/lib/demo/data";
import { useOnboarding } from "@/lib/onboarding/store";
import { ContextBanner } from "@/components/onboarding/context-banner";
import { cn } from "@/lib/utils";

const relationColors: Record<DemoEdgeRelation, string> = {
  blocks: "var(--accent-rose)",
  relates_to: "var(--muted-foreground)",
  implemented_by: "var(--accent-emerald)",
  documented_in: "var(--accent-violet)",
  generated_from: "var(--accent-amber)",
  references: "var(--accent-cyan)",
};
const allRelations = Object.keys(relationLabels) as DemoEdgeRelation[];
const NODE_HALF_W = 88;
const NODE_HALF_H = 31;
const VIEW_W = 1090;
const VIEW_H = 640;

const typeLabels = { ...demoTypeLabels, agent: "AI-агент" };
const agentType = "agent" as DemoNode["type"];
const agentNodes = buildAgentModel(demoNodes, demoEdges, demoProject).agents.map(
  (agent, index): DemoNode => ({
    id: `agent-${agent.role}`, key: `AI-${agent.role}`, type: agentType,
    title: agent.name, summary: `${agent.roleLabel} · ${agent.scopeLabel}`,
    number: index + 1, position: demoNodes.length + index, status: "in_progress",
    priority: "medium", progress: agent.autonomy, tags: [agent.scopeLabel],
    assignee: null, comments: 0, updatedAt: "—",
  }),
);
const graphNodes = [...demoNodes, ...agentNodes];
const demoPositions: typeof graphPositions = {
  ...graphPositions,
  ...Object.fromEntries(agentNodes.map((node, i) => [node.id, { x: 170 + i * 250, y: 645 }])),
};

type Point = { x: number; y: number };

function getEdgePoints(source: Point, target: Point) {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const tx = dx === 0 ? Number.POSITIVE_INFINITY : NODE_HALF_W / Math.abs(dx);
  const ty = dy === 0 ? Number.POSITIVE_INFINITY : NODE_HALF_H / Math.abs(dy);
  const t = Math.min(tx, ty);

  return {
    x1: source.x + dx * t,
    y1: source.y + dy * t,
    x2: target.x - dx * t,
    y2: target.y - dy * t,
    mx: (source.x + target.x) / 2,
    my: (source.y + target.y) / 2,
  };
}

function nodePalette(node: DemoNode) {
  if (node.type === agentType) return { stroke: "var(--accent-violet)", fill: "var(--card)" };
  if (node.type === "doc") return { stroke: "var(--accent-violet)", fill: "var(--card)" };
  if (node.type === "commit" || node.type === "merge_request")
    return { stroke: "var(--accent-amber)", fill: "var(--card)" };
  if (node.type === "bug") return { stroke: "var(--accent-rose)", fill: "var(--card)" };
  if (node.status === "done") return { stroke: "var(--accent-emerald)", fill: "var(--card)" };
  if (node.status === "in_progress")
    return { stroke: "var(--accent-amber)", fill: "var(--card)" };
  if (node.status === "review") return { stroke: "var(--accent-violet)", fill: "var(--card)" };
  if (node.status === "todo") return { stroke: "var(--accent-cyan)", fill: "var(--card)" };
  return { stroke: "var(--muted-foreground)", fill: "var(--card)" };
}

function shortLines(title: string) {
  if (title.length <= 23) return [title];
  const words = title.split(" ");
  const line1: string[] = [];
  const line2: string[] = [];

  for (const word of words) {
    if ([...line1, word].join(" ").length <= 23 && line2.length === 0) {
      line1.push(word);
    } else {
      line2.push(word);
    }
  }

  const second = line2.join(" ");
  return [
    line1.join(" "),
    second.length > 25 ? `${second.slice(0, 24)}…` : second,
  ];
}

function edgeIsVisible(edge: DemoEdge, relations: Set<DemoEdgeRelation>) {
  return relations.has(edge.relation);
}

export function GraphClient({ initialKey }: { initialKey?: string }) {
  const { plan } = useOnboarding();
  const nodes = plan?.tasks ?? graphNodes;
  const edges = plan?.edges ?? demoEdges;
  const positions = plan?.positions ?? demoPositions;

  const findById = (id: string) => nodes.find((node) => node.id === id);
  const findByKey = (key: string) => nodes.find((node) => node.key === key);
  const openBlockers = (id: string) => getOpenBlockers(id, nodes, edges);
  const related = (id: string) => getRelatedEdges(id, edges);

  const initialNode = initialKey ? findByKey(initialKey) : undefined;
  const [pickedId, setSelectedId] = useState<string | null>(null);
  const selected = (pickedId && findById(pickedId)) || initialNode || nodes[0];
  const selectedId = selected?.id ?? "";
  const [activeRelations, setActiveRelations] = useState<
    Set<DemoEdgeRelation>
  >(new Set(allRelations));
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  const neighbors = useMemo(() => {
    const result = new Set<string>();
    for (const edge of getRelatedEdges(selectedId, edges)) {
      result.add(edge.sourceId === selectedId ? edge.targetId : edge.sourceId);
    }
    return result;
  }, [edges, selectedId]);

  const searchMatches = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return null;

    return new Set(
      nodes
        .filter((node) =>
          `${node.key} ${node.title} ${node.tags.join(" ")}`
            .toLowerCase()
            .includes(normalized),
        )
        .map((node) => node.id),
    );
  }, [nodes, query]);

  const visibleEdges = edges.filter((edge) =>
    edgeIsVisible(edge, activeRelations),
  );
  const blockers = openBlockers(selectedId);
  const relatedEdges = related(selectedId);

  function toggleRelation(relation: DemoEdgeRelation) {
    setActiveRelations((current) => {
      const next = new Set(current);
      if (next.has(relation)) {
        next.delete(relation);
      } else {
        next.add(relation);
      }
      return next;
    });
  }

  function isFocusNode(nodeId: string) {
    if (searchMatches) {
      return searchMatches.has(nodeId) || selectedId === nodeId;
    }
    return nodeId === selectedId || neighbors.has(nodeId);
  }

  function isFocusEdge(edge: DemoEdge) {
    return (
      edge.sourceId === selectedId ||
      edge.targetId === selectedId ||
      (neighbors.has(edge.sourceId) && neighbors.has(edge.targetId))
    );
  }

  async function copyCapsule() {
    const text = [
      `# ${selected.key} — ${selected.title}`,
      `Тип: ${typeLabels[selected.type]} · Статус: ${statusLabels[selected.status]}`,
      "",
      selected.summary,
      "",
      blockers.length
        ? `Блокеры: ${blockers.map((node) => node.key).join(", ")}`
        : "Блокеров нет.",
      `Связи: ${
        relatedEdges
          .map((edge) => {
            const otherId =
              edge.sourceId === selectedId ? edge.targetId : edge.sourceId;
            return `${relationLabels[edge.relation]} → ${findById(otherId)?.key ?? otherId}`;
          })
          .join("; ") || "нет"
      }`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      <ContextBanner />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="overflow-hidden rounded-2xl border border-border bg-card/50">
          <div className="flex flex-col gap-3 border-b border-border p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Найти узел: ключ, тег, название…"
                className="h-9 w-full rounded-lg border border-border bg-muted/30 pl-9 pr-3 text-xs text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent-cyan/40"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {allRelations.map((relation) => {
                const active = activeRelations.has(relation);
                return (
                  <button
                    key={relation}
                    type="button"
                    onClick={() => toggleRelation(relation)}
                    title={`Показать/скрыть связь «${relationLabels[relation]}»`}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[9px] transition",
                      active
                        ? "border-border bg-muted/40 text-foreground/90"
                        : "border-border bg-transparent text-muted-foreground/50 line-through",
                    )}
                  >
                    <span
                      className="size-1.5 rounded-full"
                      style={{
                        backgroundColor: active
                          ? relationColors[relation]
                          : "var(--border)",
                      }}
                    />
                    {relationLabels[relation]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 p-3 sm:hidden">
            <div className="nf-no-scrollbar flex gap-2 overflow-x-auto">
              {nodes.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  aria-pressed={selectedId === node.id}
                  onClick={() => setSelectedId(node.id)}
                  className={cn(
                    "flex h-9 max-w-48 shrink-0 items-center gap-2 rounded-full border px-3 text-xs",
                    selectedId === node.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-muted/30 text-muted-foreground",
                  )}
                >
                  <span className="shrink-0 font-mono">{node.key}</span>
                  <span className="truncate">{node.title}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">Полотно прокручивается →</p>
          </div>
          <div className="nf-no-scrollbar relative overflow-x-auto">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_40%_35%,color-mix(in_oklab,var(--accent-cyan)_6%,transparent),transparent_55%)]" />
            <svg
              viewBox={`0 0 ${VIEW_W} ${plan ? VIEW_H : 700}`}
              className="h-auto min-h-[520px] w-full min-w-[720px] sm:min-w-[880px]"
              role="img"
              aria-label="Интерактивный граф контекста проекта"
            >
              <defs>
                {allRelations.map((relation) => (
                  <marker
                    key={relation}
                    id={`arrow-${relation}`}
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path
                      d="M 0 1 L 10 5 L 0 9 z"
                      fill={relationColors[relation]}
                    />
                  </marker>
                ))}
                <filter id="node-shadow" x="-30%" y="-40%" width="160%" height="180%">
                  <feDropShadow
                    dx="0"
                    dy="8"
                    stdDeviation="10"
                    floodColor="var(--foreground)"
                    floodOpacity="0.45"
                  />
                </filter>
              </defs>

              <g>
                {visibleEdges.map((edge) => {
                  const source = positions[edge.sourceId];
                  const target = positions[edge.targetId];
                  if (!source || !target) return null;

                  const points = getEdgePoints(source, target);
                  const focused = isFocusEdge(edge);
                  const color = relationColors[edge.relation];

                  return (
                    <g
                      key={edge.id}
                      className={cn(
                        "transition-opacity",
                        edge.relation === "blocks" && "graph-edge-flow",
                      )}
                      opacity={focused ? 0.95 : 0.16}
                    >
                      <line
                        x1={points.x1}
                        y1={points.y1}
                        x2={points.x2}
                        y2={points.y2}
                        stroke={color}
                        strokeWidth={focused ? 2 : 1.2}
                        strokeDasharray={
                          edge.relation === "blocks" ? "7 6" : undefined
                        }
                        markerEnd={`url(#arrow-${edge.relation})`}
                      />
                      {focused && (
                        <text
                          x={points.mx}
                          y={points.my - 6}
                          textAnchor="middle"
                          fontSize="9"
                          fill={color}
                          className="pointer-events-none select-none"
                        >
                          {relationLabels[edge.relation]}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>

              <g>
                {nodes.map((node, index) => {
                  const position = positions[node.id];
                  if (!position) return null;

                  const palette = nodePalette(node);
                  const active = node.id === selectedId;
                  const focused = isFocusNode(node.id);
                  const lines = shortLines(node.title);
                  const blocked = openBlockers(node.id).length > 0;

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${position.x} ${position.y})`}
                      onClick={() => setSelectedId(node.id)}
                      className="nf-graph-node cursor-pointer"
                      style={{ animationDelay: `${Math.min(index, 10) * 24}ms` }}
                      opacity={focused ? 1 : 0.22}
                    >
                      {active && (
                        <rect
                          x={-NODE_HALF_W - 5}
                          y={-NODE_HALF_H - 5}
                          width={(NODE_HALF_W + 5) * 2}
                          height={(NODE_HALF_H + 5) * 2}
                          rx="17"
                          fill="none"
                          stroke="var(--accent-cyan)"
                          strokeWidth="1.5"
                          strokeDasharray="4 4"
                          opacity="0.8"
                        />
                      )}
                      <rect
                        x={-NODE_HALF_W}
                        y={-NODE_HALF_H}
                        width={NODE_HALF_W * 2}
                        height={NODE_HALF_H * 2}
                        rx="13"
                        fill={palette.fill}
                        stroke={active ? "var(--accent-cyan)" : palette.stroke}
                        strokeWidth={active ? 2 : 1.2}
                        filter="url(#node-shadow)"
                      />
                      <circle
                        cx={-NODE_HALF_W + 13}
                        cy={-NODE_HALF_H + 12}
                        r="3"
                        fill={palette.stroke}
                      />
                      <text
                        x={-NODE_HALF_W + 22}
                        y={-NODE_HALF_H + 15}
                        fontSize="9"
                        fontFamily="ui-monospace, monospace"
                        fill="var(--muted-foreground)"
                      >
                        {node.key}
                      </text>
                      <text
                        x={NODE_HALF_W - 10}
                        y={-NODE_HALF_H + 15}
                        textAnchor="end"
                        fontSize="8"
                        fill={blocked ? "var(--accent-rose)" : "var(--muted-foreground)"}
                      >
                        {blocked ? "blocked" : typeLabels[node.type]}
                      </text>

                      {lines.map((line, index) => (
                        <text
                          key={index}
                          x={-NODE_HALF_W + 11}
                          y={4 + index * 13}
                          fontSize="10.5"
                          fontWeight="500"
                          fill="var(--foreground)"
                        >
                          {line}
                        </text>
                      ))}

                      {node.aiGenerated && (
                        <text
                          x={NODE_HALF_W - 10}
                          y={NODE_HALF_H - 9}
                          textAnchor="end"
                          fontSize="7.5"
                          fill="var(--accent-violet)"
                        >
                          ✦ AI
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-[10px] text-muted-foreground">
            <div className="flex flex-wrap items-center gap-3">
              <span>{nodes.length} узлов</span>
              <span>{visibleEdges.length} связей</span>
              <span className="text-accent-rose">
                {nodes.filter((node) => openBlockers(node.id).length > 0).length}{" "}
                заблокировано
              </span>
            </div>
            <span>Кликните узел · связи подсветятся · фильтры работают</span>
          </div>
        </section>

        <aside className="rounded-2xl border border-border bg-card/50 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] text-accent-cyan">
                  {selected.key}
                </span>
                <Badge variant="default">{typeLabels[selected.type]}</Badge>
                <Badge
                  variant={
                    selected.status === "done"
                      ? "emerald"
                      : selected.status === "in_progress"
                        ? "amber"
                        : selected.status === "review"
                          ? "violet"
                          : "cyan"
                  }
                >
                  {statusLabels[selected.status]}
                </Badge>
              </div>
              <h2 className="mt-3 text-lg font-semibold leading-6 tracking-tight text-foreground">
                {selected.title}
              </h2>
            </div>
          </div>

          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            {selected.summary}
          </p>

          {selected.content && (
            <div className="mt-3 rounded-xl border border-border bg-muted/20 p-3 text-[11px] leading-5 text-muted-foreground">
              {selected.content}
            </div>
          )}

          {blockers.length > 0 && (
            <div className="mt-4 rounded-xl border border-accent-rose/20 bg-accent-rose/[0.05] p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-accent-rose">
                <AlertTriangle className="size-3.5" />
                Открытые блокеры
              </p>
              <div className="mt-2 space-y-1.5">
                {blockers.map((blocker) => (
                  <button
                    key={blocker.id}
                    type="button"
                    onClick={() => setSelectedId(blocker.id)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg bg-muted/30 px-2.5 py-2 text-left text-[10px] text-foreground/90 transition hover:bg-muted/50 hover:text-foreground"
                  >
                    <span className="min-w-0 truncate">
                      <span className="font-mono text-accent-rose">
                        {blocker.key}
                      </span>{" "}
                      {blocker.title}
                    </span>
                    <ArrowRight className="size-3 shrink-0 text-muted-foreground/70" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
              <Layers className="size-3" />
              Связи узла
            </p>
            <div className="mt-2 space-y-1.5">
              {relatedEdges.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">
                  Пока нет связей — AI предложит их при анализе.
                </p>
              ) : (
                relatedEdges.map((edge) => {
                  const outgoing = edge.sourceId === selectedId;
                  const otherId = outgoing ? edge.targetId : edge.sourceId;
                  const other = findById(otherId);
                  if (!other) return null;

                  return (
                    <button
                      key={edge.id}
                      type="button"
                      onClick={() => setSelectedId(other.id)}
                      className="flex w-full items-center gap-2 rounded-lg border border-border bg-muted/20 px-2.5 py-2 text-left transition hover:border-border hover:bg-muted/40"
                    >
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: relationColors[edge.relation],
                        }}
                      />
                      <span className="shrink-0 text-[9px] text-muted-foreground">
                        {relationLabels[edge.relation]}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[10px] text-foreground/90">
                        <span className="font-mono text-muted-foreground">
                          {other.key}
                        </span>{" "}
                        {other.title}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {selected.git && selected.git.length > 0 && (
            <div className="mt-4">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
                <GitBranch className="size-3" />
                Git-связи
              </p>
              <div className="mt-2 space-y-1.5">
                {selected.git.map((link) => (
                  <div
                    key={link.label}
                    className="flex items-center gap-2 rounded-lg border border-border bg-muted/20 px-2.5 py-2 text-[10px] text-foreground/90"
                  >
                    {link.type === "commit" ? (
                      <GitCommitHorizontal className="size-3 text-accent-amber" />
                    ) : link.type === "branch" ? (
                      <GitBranch className="size-3 text-accent-cyan" />
                    ) : (
                      <FileText className="size-3 text-accent-violet" />
                    )}
                    <span className="truncate font-mono">{link.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 grid gap-2">
            <button
              type="button"
              onClick={copyCapsule}
              className="inline-flex h-9 w-full items-center justify-center sm:w-auto gap-2 rounded-lg border border-border bg-muted/30 text-xs text-foreground transition hover:border-accent-cyan/30 hover:bg-accent-cyan/[0.06]"
            >
              {copied ? (
                <>
                  <Check className="size-3.5 text-accent-emerald" />
                  Капсула скопирована
                </>
              ) : (
                <>
                  <Copy className="size-3.5 text-accent-cyan" />
                  Скопировать капсулу
                </>
              )}
            </button>
            <Link
              href={`/brain?task=${selected.key}`}
              className="inline-flex h-9 w-full items-center justify-center sm:w-auto gap-2 rounded-lg bg-primary text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              <Sparkles className="size-3.5" />
              Разобрать с AI
              <ExternalLink className="size-3" />
            </Link>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-accent-emerald/15 bg-accent-emerald/[0.04] p-2.5 text-[10px] leading-4 text-accent-emerald/70">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-accent-emerald" />
            Граф читается из одного источника: nodes + edges. AI не может
            сослаться на узел чужого проекта.
          </div>
        </aside>
      </div>
    </div>
  );
}
