"use client";

import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Crosshair,
  ExternalLink,
  FileText,
  GitBranch,
  GitCommitHorizontal,
  Layers,
  Network,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { buildAgentModel } from "@/lib/agents/model";
import { Badge } from "@/components/ui/badge";
import {
  CanvasChrome,
  CanvasPill,
} from "@/components/canvas/canvas-chrome";
import { boundsOf, wire } from "@/components/canvas/geometry";
import { useCanvasViewport } from "@/components/canvas/use-canvas-viewport";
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
  documented_in: "var(--muted-foreground)",
  generated_from: "var(--accent-amber)",
  references: "var(--muted-foreground)",
};
const allRelations = Object.keys(relationLabels) as DemoEdgeRelation[];
const NODE_HALF_W = 88;
const NODE_HALF_H = 31;
const VIEW_W = 1090;
const VIEW_H = 700;

/** Цвет полосы состояния — как «порт» в редакторе узлов. */
function statusColor(node: DemoNode, isAgent: boolean) {
  if (isAgent) return "var(--accent-violet)";
  if (node.type === "bug") return "var(--accent-rose)";
  if (node.status === "done") return "var(--accent-emerald)";
  if (node.status === "in_progress") return "var(--accent-amber)";
  if (node.status === "review") return "var(--accent-violet)";
  return "var(--accent-cyan)";
}

const typeLabels = { ...demoTypeLabels, agent: "AI-агент" };
const agentType = "agent" as DemoNode["type"];
const agentNodes = buildAgentModel(demoNodes, demoEdges, demoProject).agents.map(
  (agent, index): DemoNode => ({
    id: `agent-${agent.role}`,
    key: `AI-${agent.role}`,
    type: agentType,
    title: agent.name,
    summary: `${agent.roleLabel} · ${agent.scopeLabel}`,
    number: index + 1,
    position: demoNodes.length + index,
    status: "in_progress",
    priority: "medium",
    progress: agent.autonomy,
    tags: [agent.scopeLabel],
    assignee: null,
    comments: 0,
    updatedAt: "—",
  }),
);
const graphNodes = [...demoNodes, ...agentNodes];
const demoPositions: typeof graphPositions = {
  ...graphPositions,
  ...Object.fromEntries(
    agentNodes.map((node, i) => [node.id, { x: 170 + i * 250, y: 645 }]),
  ),
};

function shortLines(title: string) {
  if (title.length <= 24) return [title];
  const words = title.split(" ");
  const line1: string[] = [];
  const line2: string[] = [];

  for (const word of words) {
    if ([...line1, word].join(" ").length <= 24 && line2.length === 0) {
      line1.push(word);
    } else {
      line2.push(word);
    }
  }

  const second = line2.join(" ");
  return [
    line1.join(" "),
    second.length > 26 ? `${second.slice(0, 25)}…` : second,
  ];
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
  const [pickedId, setPickedId] = useState<string | null>(null);
  const selected = (pickedId && findById(pickedId)) || initialNode || nodes[0];
  const selectedId = selected?.id ?? "";
  const [activeRelations, setActiveRelations] = useState<
    Set<DemoEdgeRelation>
  >(new Set(allRelations));
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isolate, setIsolate] = useState(false);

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
    activeRelations.has(edge.relation),
  );
  const blockers = openBlockers(selectedId);
  const relatedEdges = related(selectedId);
  const blockedCount = nodes.filter(
    (node) => openBlockers(node.id).length > 0,
  ).length;

  /**
   * Полотно не обрезает план: viewBox — объединение базового окна и реальных
   * координат узлов. Иначе узлы из дальних колонок уходили бы за край.
   */
  const contentBounds = useMemo(
    () => boundsOf(Object.values(positions), NODE_HALF_W, NODE_HALF_H),
    [positions],
  );
  const canvasArea = useMemo(
    () => ({
      minX: Math.min(0, contentBounds.minX - 44),
      minY: Math.min(0, contentBounds.minY - 44),
      maxX: Math.max(VIEW_W, contentBounds.maxX + 44),
      maxY: Math.max(VIEW_H - 80, contentBounds.maxY + 44),
    }),
    [contentBounds],
  );
  const canvasWidth = canvasArea.maxX - canvasArea.minX;
  const canvasHeight = canvasArea.maxY - canvasArea.minY;

  const viewport = useCanvasViewport({
    width: canvasWidth,
    height: canvasHeight,
  });
  const fit = viewport.fit;
  const dataKey = `${nodes.length}:${edges.length}:${plan ? "plan" : "demo"}`;
  useEffect(() => {
    fit(contentBounds, 54);
  }, [fit, contentBounds, dataKey]);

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
    if (searchMatches) return searchMatches.has(nodeId) || selectedId === nodeId;
    return nodeId === selectedId || neighbors.has(nodeId);
  }

  function isFocusEdge(edge: DemoEdge) {
    if (searchMatches) {
      return searchMatches.has(edge.sourceId) || searchMatches.has(edge.targetId);
    }
    return (
      edge.sourceId === selectedId ||
      edge.targetId === selectedId ||
      (neighbors.has(edge.sourceId) && neighbors.has(edge.targetId))
    );
  }

  function pick(nodeId: string) {
    if (viewport.wasPan()) return;
    setPickedId(nodeId);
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
        <section className="min-w-0">
          <div className="space-y-2 p-0 sm:hidden">
            <div className="nf-no-scrollbar flex gap-2 overflow-x-auto">
              {nodes.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  aria-pressed={selectedId === node.id}
                  onClick={() => setPickedId(node.id)}
                  className={cn(
                    "flex h-9 max-w-48 shrink-0 items-center gap-1.5 rounded-md border px-3 text-xs",
                    selectedId === node.id
                      ? "border-foreground/20 bg-primary text-primary-foreground"
                      : "border-border bg-surface-2 text-muted-foreground",
                  )}
                >
                  <span className="shrink-0 font-mono">{node.key}</span>
                  <span className="truncate">{node.title}</span>
                </button>
              ))}
            </div>
          </div>

          <CanvasChrome
            viewport={viewport}
            label="Интерактивный граф контекста проекта"
            minHeight={420}
            onFit={() => viewport.fit(contentBounds, 54)}
            title={
              <div className="nf-canvas-chip mx-auto inline-flex max-w-full items-center gap-2 rounded-xl px-3 py-1.5 text-[11px]">
                <span className="size-1.5 shrink-0 rounded-full bg-accent-ink" />
                <span className="truncate font-medium text-foreground/90">
                  {plan?.project.name ?? demoProject.name}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {plan?.project.key ?? demoProject.key}
                </span>
              </div>
            }
            toolbar={
              <>
                <label className="nf-canvas-chip relative flex items-center gap-1.5 rounded-xl pl-2.5 pr-2 py-1.5">
                  <Search className="size-3.5 shrink-0 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Узел: ключ, тег, название…"
                    className="w-32 bg-transparent text-[11px] text-foreground outline-none placeholder:text-muted-foreground/70 sm:w-44"
                  />
                </label>
                {allRelations.map((relation) => {
                  const active = activeRelations.has(relation);
                  return (
                    <CanvasPill
                      key={relation}
                      active={active}
                      title={`Показать/скрыть связь «${relationLabels[relation]}»`}
                      onClick={() => toggleRelation(relation)}
                      className={cn(!active && "opacity-55")}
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
                    </CanvasPill>
                  );
                })}
              </>
            }
            actions={
              <CanvasPill
                active={isolate}
                title="Оставить только выбранный узел и его окружение"
                onClick={() => setIsolate((value) => !value)}
              >
                <Crosshair className="size-3.5" />
                <span className="hidden sm:inline">Только фокус</span>
              </CanvasPill>
            }
            legend={
              <>
                {allRelations.map((relation) => (
                  <span
                    key={relation}
                    className="inline-flex items-center gap-1.5 text-[10px] text-muted-foreground"
                  >
                    <span
                      className="h-px w-3.5"
                      style={{ backgroundColor: relationColors[relation] }}
                    />
                    {relationLabels[relation]}
                  </span>
                ))}
              </>
            }
            hudLeft={[
              `N ${nodes.length} · E ${visibleEdges.length}`,
              `FOCUS ${selected?.key ?? "—"}`,
            ]}
            hudRight={[`BLOCKED ${blockedCount}`, `S ${viewport.zoomPercent}`]}
            dock={
              <div className="nf-canvas-chip flex items-center gap-3 rounded-2xl px-3 py-2.5">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: selected
                      ? statusColor(selected, selected.type === agentType)
                      : "var(--muted-foreground)",
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-foreground">
                    <span className="font-mono text-muted-foreground">
                      {selected?.key}
                    </span>{" "}
                    {selected?.title}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {selected ? typeLabels[selected.type] : ""} ·{" "}
                    {selected ? statusLabels[selected.status] : ""} ·{" "}
                    {relatedEdges.length} связей
                    {blockers.length > 0
                      ? ` · ${blockers.length} блокер(ов)`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={copyCapsule}
                  title="Скопировать капсулу контекста"
                  className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-2 text-muted-foreground transition hover:text-foreground"
                >
                  {copied ? (
                    <Check className="size-3.5 text-accent-emerald" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
                <Link
                  href={`/brain?task=${selected?.key}`}
                  className="hidden size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary-hover sm:flex"
                  title="Разобрать с AI"
                >
                  <Sparkles className="size-3.5" />
                </Link>
              </div>
            }
          >
            <svg
              ref={viewport.svgRef}
              viewBox={`${canvasArea.minX} ${canvasArea.minY} ${canvasWidth} ${canvasHeight}`}
              className="block min-h-[420px] w-full"
              style={{ aspectRatio: `${canvasWidth} / ${canvasHeight}` }}
              role="img"
              aria-label="Полотно графа: узлы контекста и связи между ними"
            >
              <defs>
                <pattern
                  id="nf-graph-dots"
                  width="26"
                  height="26"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="1.4" cy="1.4" r="1.1" fill="var(--canvas-dot)" />
                </pattern>
                <filter
                  id="nf-graph-shadow"
                  x="-40%"
                  y="-60%"
                  width="180%"
                  height="240%"
                >
                  <feDropShadow
                    dx="0"
                    dy="9"
                    stdDeviation="9"
                    floodColor="#000000"
                    floodOpacity="0.5"
                  />
                </filter>
                <filter
                  id="nf-graph-glow"
                  x="-60%"
                  y="-80%"
                  width="220%"
                  height="260%"
                >
                  <feGaussianBlur stdDeviation="7" result="blur" />
                </filter>
                {allRelations.map((relation) => (
                  <marker
                    key={relation}
                    id={`arrow-${relation}`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path
                      d="M 0 1.5 L 9 5 L 0 8.5 z"
                      fill={relationColors[relation]}
                    />
                  </marker>
                ))}
              </defs>

              <g transform={viewport.transform}>
                <rect
                  x={-4000}
                  y={-4000}
                  width={8000}
                  height={8000}
                  fill="url(#nf-graph-dots)"
                />

                <g>
                  {visibleEdges.map((edge, index) => {
                    const source = positions[edge.sourceId];
                    const target = positions[edge.targetId];
                    if (!source || !target) return null;

                    const path = wire(
                      source,
                      target,
                      NODE_HALF_W,
                      NODE_HALF_H,
                    );
                    const focused = isFocusEdge(edge);
                    const color = relationColors[edge.relation];

                    return (
                      <g
                        key={edge.id}
                        className="nf-edge"
                        opacity={isolate && !focused ? 0 : focused ? 1 : 0.16}
                      >
                        <path
                          d={path.path}
                          fill="none"
                          stroke={color}
                          strokeWidth={focused ? 1.9 : 1.15}
                          strokeLinecap="round"
                          markerEnd={`url(#arrow-${edge.relation})`}
                          className={cn(focused && "nf-edge-flow")}
                          data-fast={focused}
                        />
                        <circle
                          cx={path.x1}
                          cy={path.y1}
                          r={focused ? 2.9 : 2.1}
                          fill={color}
                        />
                        <circle
                          cx={path.x2}
                          cy={path.y2}
                          r={focused ? 2.9 : 2.1}
                          fill={color}
                        />
                        {focused && (
                          <>
                            <circle
                              r="2.6"
                              fill={color}
                              className="pointer-events-none"
                            >
                              <animateMotion
                                dur="2.9s"
                                begin={`${-(index % 6) * 0.42}s`}
                                repeatCount="indefinite"
                                path={path.path}
                              />
                            </circle>
                            <text
                              x={path.midX}
                              y={path.midY - 7}
                              textAnchor="middle"
                              fontSize="8.5"
                              fill={color}
                              className="pointer-events-none select-none"
                            >
                              {relationLabels[edge.relation]}
                            </text>
                          </>
                        )}
                      </g>
                    );
                  })}
                </g>

                <g>
                  {nodes.map((node, index) => {
                    const position = positions[node.id];
                    if (!position) return null;

                    const isAgent = node.type === agentType;
                    const accent = statusColor(node, isAgent);
                    const active = node.id === selectedId;
                    const focused = isFocusNode(node.id);
                    const lines = shortLines(node.title);
                    const blocked = openBlockers(node.id).length > 0;

                    return (
                      <g
                        key={node.id}
                        transform={`translate(${position.x} ${position.y})`}
                      >
                        <g
                          className="nf-canvas-node nf-canvas-card-in cursor-pointer outline-none"
                          data-lift={hoveredId === node.id}
                          opacity={isolate && !focused ? 0.12 : focused ? 1 : 0.3}
                          style={{
                            animationDelay: `${Math.min(index, 12) * 34}ms`,
                          }}
                          tabIndex={0}
                          role="button"
                          aria-pressed={active}
                          aria-label={`${node.key}, ${node.title}, ${typeLabels[node.type]}${blocked ? ", заблокировано" : ""}`}
                          onPointerEnter={() => setHoveredId(node.id)}
                          onPointerLeave={() =>
                            setHoveredId((current) =>
                              current === node.id ? null : current,
                            )
                          }
                          onClick={() => pick(node.id)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              setPickedId(node.id);
                            }
                          }}
                        >
                          {active && (
                            <>
                              <rect
                                x={-NODE_HALF_W - 7}
                                y={-NODE_HALF_H - 7}
                                width={(NODE_HALF_W + 7) * 2}
                                height={(NODE_HALF_H + 7) * 2}
                                rx="20"
                                fill="none"
                                stroke="var(--accent-ink)"
                                strokeWidth="1.6"
                                filter="url(#nf-graph-glow)"
                                opacity="0.5"
                              />
                              <rect
                                x={-NODE_HALF_W - 5}
                                y={-NODE_HALF_H - 5}
                                width={(NODE_HALF_W + 5) * 2}
                                height={(NODE_HALF_H + 5) * 2}
                                rx="18"
                                fill="none"
                                stroke="var(--accent-ink)"
                                strokeWidth="1.4"
                                strokeDasharray="5 5"
                                className="nf-focus-ring"
                                opacity="0.9"
                              />
                            </>
                          )}

                          <rect
                            x={-NODE_HALF_W}
                            y={-NODE_HALF_H}
                            width={NODE_HALF_W * 2}
                            height={NODE_HALF_H * 2}
                            rx="14"
                            fill="var(--canvas-card)"
                            stroke={active ? "var(--accent-ink)" : "var(--border)"}
                            strokeWidth={active ? 1.6 : 1}
                            filter="url(#nf-graph-shadow)"
                          />
                          <path
                            d={`M ${-NODE_HALF_W + 14} ${-NODE_HALF_H} H ${
                              NODE_HALF_W - 14
                            } A 14 14 0 0 1 ${NODE_HALF_W} ${-NODE_HALF_H + 14} V ${
                              -NODE_HALF_H + 17
                            } H ${-NODE_HALF_W} V ${-NODE_HALF_H + 14} A 14 14 0 0 1 ${
                              -NODE_HALF_W + 14
                            } ${-NODE_HALF_H} Z`}
                            fill="var(--canvas-card-head)"
                          />
                          <line
                            x1={-NODE_HALF_W}
                            x2={NODE_HALF_W}
                            y1={-NODE_HALF_H + 17}
                            y2={-NODE_HALF_H + 17}
                            stroke="var(--border)"
                            strokeWidth="1"
                          />

                          <circle
                            cx={-NODE_HALF_W + 11}
                            cy={-NODE_HALF_H + 8.5}
                            r="2.8"
                            fill={accent}
                          />
                          <text
                            x={-NODE_HALF_W + 18}
                            y={-NODE_HALF_H + 11.5}
                            fontSize="8.5"
                            fontFamily="ui-monospace, monospace"
                            fill="var(--muted-foreground)"
                          >
                            {node.key}
                          </text>
                          <text
                            x={NODE_HALF_W - 9}
                            y={-NODE_HALF_H + 11.5}
                            textAnchor="end"
                            fontSize="7.6"
                            fontFamily="ui-monospace, monospace"
                            fill={
                              blocked ? "var(--accent-rose)" : "var(--muted-foreground)"
                            }
                          >
                            {blocked ? "BLOCKED" : typeLabels[node.type].toUpperCase()}
                          </text>

                          {lines.map((line, lineIndex) => (
                            <text
                              key={lineIndex}
                              x={-NODE_HALF_W + 11}
                              y={4 + lineIndex * 13}
                              fontSize="10.5"
                              fontWeight="500"
                              fill="var(--foreground)"
                            >
                              {line}
                            </text>
                          ))}

                          {node.aiGenerated && (
                            <text
                              x={NODE_HALF_W - 9}
                              y={NODE_HALF_H - 8}
                              textAnchor="end"
                              fontSize="7.4"
                              fill="var(--accent-ink)"
                            >
                              ✦ AI
                            </text>
                          )}

                          <circle
                            cx={-NODE_HALF_W - 3}
                            cy={0}
                            r={focused ? 3.4 : 2.4}
                            fill="var(--canvas-card)"
                            stroke={accent}
                            strokeWidth="1.4"
                          />
                          <circle
                            cx={NODE_HALF_W + 3}
                            cy={0}
                            r={focused ? 3.4 : 2.4}
                            fill={focused ? accent : "var(--canvas-card)"}
                            stroke={accent}
                            strokeWidth="1.4"
                          />
                          {focused && (
                            <>
                              <circle
                                cx={-NODE_HALF_W - 3}
                                cy={0}
                                r="4"
                                fill="none"
                                stroke={accent}
                                strokeWidth="1"
                                className="nf-port-live"
                              />
                              <circle
                                cx={NODE_HALF_W + 3}
                                cy={0}
                                r="4"
                                fill="none"
                                stroke={accent}
                                strokeWidth="1"
                                className="nf-port-live"
                                style={{ animationDelay: "0.4s" }}
                              />
                            </>
                          )}
                        </g>
                      </g>
                    );
                  })}
                </g>
              </g>
            </svg>
          </CanvasChrome>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-muted-foreground">
            <span>
              Тянем полотно — двигаем · колесо — масштаб · двойной клик по узлу —
              фокус
            </span>
            <span>
              {nodes.length} узлов · {visibleEdges.length} связей ·{" "}
              <span className="text-accent-rose">{blockedCount} заблокировано</span>
            </span>
          </div>
        </section>

        <aside className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] text-muted-foreground">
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
              <h2 className="mt-3 text-lg font-medium leading-6 tracking-tight text-foreground">
                {selected.title}
              </h2>
            </div>
          </div>

          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            {selected.summary}
          </p>

          {selected.content && (
            <div className="mt-3 rounded-xl border border-border bg-surface-2 p-3 text-[11px] leading-5 text-muted-foreground">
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
                    onClick={() => setPickedId(blocker.id)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg bg-surface-2 px-2.5 py-2 text-left text-[10px] text-foreground/90 transition hover:bg-surface-hover hover:text-foreground"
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
            <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70">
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
                      onClick={() => setPickedId(other.id)}
                      className="flex w-full items-center gap-2 rounded-lg border border-border bg-surface-2 px-2.5 py-2 text-left transition hover:bg-surface-hover"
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
              <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70">
                <GitBranch className="size-3" />
                Git-связи
              </p>
              <div className="mt-2 space-y-1.5">
                {selected.git.map((link) => (
                  <div
                    key={link.label}
                    className="flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-2.5 py-2 text-[10px] text-foreground/90"
                  >
                    {link.type === "commit" ? (
                      <GitCommitHorizontal className="size-3 text-accent-amber" />
                    ) : link.type === "branch" ? (
                      <GitBranch className="size-3 text-muted-foreground" />
                    ) : (
                      <FileText className="size-3 text-muted-foreground" />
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
              className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface-2 text-xs text-foreground transition hover:bg-surface-hover sm:w-auto"
            >
              {copied ? (
                <>
                  <Check className="size-3.5 text-accent-emerald" />
                  Капсула скопирована
                </>
              ) : (
                <>
                  <Copy className="size-3.5 text-muted-foreground" />
                  Скопировать капсулу
                </>
              )}
            </button>
            <Link
              href={`/brain?task=${selected.key}`}
              className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary text-xs font-medium text-primary-foreground transition hover:bg-primary-hover sm:w-auto"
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

          <div className="mt-4 flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <Network className="size-3" />
            Порты слева — входы, справа — выходы. Толщина связи растёт в фокусе.
          </div>
        </aside>
      </div>
    </div>
  );
}
