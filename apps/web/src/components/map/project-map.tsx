"use client";

import {
  Activity,
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  Flame,
  MapPin,
  MessagesSquare,
  Network,
  Plus,
  Radar,
  Route as RouteIcon,
  Search,
  ShieldCheck,
  Sparkles,
  Waypoints,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { DemoNode } from "@/lib/demo/data";
import { useOnboarding } from "@/lib/onboarding/store";
import {
  blastRadius,
  edgeKindLabels,
  healthLabels,
  nodeKindLabels,
  type MapEdge,
  type MapEdgeKind,
  type MapHealth,
  type MapInsight,
  type MapInsightKind,
  type MapNode,
  type MapTone,
  type ProjectMap,
} from "@/lib/project/map";
import { layoutProjectMap, type MapNodeLayout } from "@/lib/project/map-layout";
import { cn } from "@/lib/utils";

type ProjectMapProps = {
  map: ProjectMap;
  embedded?: boolean;
};

type TourStep = {
  title: string;
  detail: string;
  nodeIds: string[];
  routeId: string | null;
  focusId: string | null;
};

const toneColor: Record<MapTone, string> = {
  cyan: "var(--accent-cyan)",
  violet: "var(--accent-violet)",
  emerald: "var(--accent-emerald)",
  amber: "var(--accent-amber)",
  rose: "var(--accent-rose)",
  indigo: "var(--accent-indigo)",
  slate: "var(--muted-foreground)",
};

const edgeColor: Record<MapEdgeKind, string> = {
  calls: "var(--accent-ink)",
  reads: "var(--accent-emerald)",
  tests: "var(--accent-sky)",
  deploys: "var(--accent-amber)",
  documents: "var(--muted-foreground)",
  depends: "var(--accent-violet)",
};

const healthColor: Record<MapHealth, string> = {
  healthy: "var(--accent-emerald)",
  watch: "var(--muted-foreground)",
  fragile: "var(--accent-amber)",
  broken: "var(--accent-rose)",
};

const insightIcon: Record<MapInsightKind, typeof Activity> = {
  bottleneck: Activity,
  bridge: Waypoints,
  hotspot: Flame,
  shield: ShieldCheck,
  island: Network,
};

const insightLabel: Record<MapInsightKind, string> = {
  bottleneck: "узкое место",
  bridge: "мост",
  hotspot: "горячая точка",
  shield: "щит",
  island: "остров",
};

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function edgeGeometry(source: MapNodeLayout, target: MapNodeLayout) {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const length = Math.hypot(dx, dy);
  if (length === 0) return null;

  const tx = dx === 0 ? Number.POSITIVE_INFINITY : (source.width / 2 + 4) / Math.abs(dx);
  const ty = dy === 0 ? Number.POSITIVE_INFINITY : (source.height / 2 + 4) / Math.abs(dy);
  const t = Math.min(tx, ty);
  const x1 = source.x + dx * t;
  const y1 = source.y + dy * t;
  const x2 = target.x - dx * t;
  const y2 = target.y - dy * t;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const curve = Math.min(46, length * 0.12);
  const nx = -dy / length;
  const ny = dx / length;
  const cx = mx + nx * curve;
  const cy = my + ny * curve;

  return {
    path: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`,
    labelX: mx + nx * curve * 0.55,
    labelY: my + ny * curve * 0.55 - 5,
  };
}

export function ProjectMap({ map, embedded = false }: ProjectMapProps) {
  const { plan, boardTasks, saveTasks } = useOnboarding();
  const [selectedId, setSelectedId] = useState<string | null>(
    map.nodes[0]?.id ?? null,
  );
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);
  const [mode, setMode] = useState<"explore" | "impact">("explore");
  const [query, setQuery] = useState("");
  const [showEdges, setShowEdges] = useState(true);
  const [riskOnly, setRiskOnly] = useState(false);
  const [tourIndex, setTourIndex] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    setSelectedId((current) =>
      current && map.nodes.some((node) => node.id === current)
        ? current
        : (map.nodes[0]?.id ?? null),
    );
    setActiveRouteId(null);
    setMode("explore");
    setTourIndex(null);
  }, [map]);

  const layout = useMemo(() => layoutProjectMap(map), [map]);
  const selected = map.nodes.find((node) => node.id === selectedId) ?? null;
  const blast = useMemo(
    () =>
      mode === "impact" && selectedId ? blastRadius(map, selectedId) : null,
    [map, mode, selectedId],
  );
  const activeRoute =
    map.routes.find((route) => route.id === activeRouteId) ?? null;

  const tourSteps = useMemo<TourStep[]>(() => {
    const steps: TourStep[] = [
      {
        title: "Обзор карты",
        detail: `${map.summary} Нажмите на любой узел или включите маршрут — карта подсветит связи.`,
        nodeIds: [],
        routeId: null,
        focusId: map.nodes[0]?.id ?? null,
      },
    ];
    for (const route of map.routes) {
      steps.push({
        title: `Маршрут «${route.name}»`,
        detail: route.description,
        nodeIds: route.nodeIds,
        routeId: route.id,
        focusId: route.nodeIds[0] ?? null,
      });
    }
    const lead = map.insights[0];
    if (lead) {
      steps.push({
        title: "Главный вывод карты",
        detail: `${lead.title}. ${lead.detail}`,
        nodeIds: lead.nodeId ? [lead.nodeId] : [],
        routeId: null,
        focusId: lead.nodeId ?? null,
      });
    }
    return steps;
  }, [map]);

  const tourStep = tourIndex !== null ? (tourSteps[tourIndex] ?? null) : null;

  const routeSet = useMemo(
    () => new Set(activeRoute?.nodeIds ?? []),
    [activeRoute],
  );
  const tourSet = useMemo(
    () => new Set(tourStep?.nodeIds ?? []),
    [tourStep],
  );
  const matchSet = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return null;
    return new Set(
      map.nodes
        .filter((node) =>
          `${node.label} ${node.path ?? ""} ${node.tags.join(" ")}`
            .toLowerCase()
            .includes(normalized),
        )
        .map((node) => node.id),
    );
  }, [map.nodes, query]);
  const affectedSet = useMemo(
    () => new Set(blast ? blast.affectedIds : []),
    [blast],
  );
  const blastSet = useMemo(
    () =>
      new Set(
        blast
          ? [
              blast.nodeId,
              ...blast.affectedIds,
              ...blast.shields.map((node) => node.id),
            ]
          : [],
      ),
    [blast],
  );
  const focusSet = useMemo(() => {
    if (matchSet) return matchSet;
    if (activeRoute) return routeSet;
    if (tourStep && tourSet.size > 0) return tourSet;
    if (blast) return blastSet;
    return null;
  }, [matchSet, activeRoute, routeSet, tourStep, tourSet, blast, blastSet]);

  function chooseNode(id: string) {
    setSelectedId(id);
    if (tourIndex !== null) setTourIndex(null);
    if (activeRouteId && !routeSet.has(id)) setActiveRouteId(null);
  }

  function pickRoute(route: ProjectMap["routes"][number]) {
    const next = activeRouteId === route.id ? null : route.id;
    setActiveRouteId(next);
    setTourIndex(null);
    setMode("explore");
    if (next) setSelectedId(route.nodeIds[0] ?? selectedId);
  }

  function toggleImpact() {
    if (mode === "impact") {
      setMode("explore");
      return;
    }
    setMode("impact");
    setActiveRouteId(null);
    setTourIndex(null);
    if (!selectedId) setSelectedId(map.nodes[0]?.id ?? null);
  }

  function goTour(index: number | null) {
    if (index === null) {
      setTourIndex(null);
      return;
    }
    const step = tourSteps[index];
    if (!step) {
      setTourIndex(null);
      return;
    }
    setTourIndex(index);
    setActiveRouteId(step.routeId);
    setSelectedId(step.focusId);
    setMode("explore");
  }

  function addInsight(insight: MapInsight) {
    const id = `map-${insight.id}`;
    const existing = boardTasks.find((task) => task.id === id);
    if (existing) {
      setToast(`Уже в канбане: ${existing.key} · ${existing.title}`);
      return;
    }
    const number = Math.max(0, ...boardTasks.map((task) => task.number)) + 1;
    const key = `${plan?.project.key ?? map.project.key}-${number}`;
    const priority: DemoNode["priority"] =
      insight.kind === "hotspot" || insight.kind === "bottleneck"
        ? "high"
        : insight.kind === "bridge"
          ? "high"
          : "medium";
    const task: DemoNode = {
      id,
      number,
      key,
      type: "task",
      title: insight.action,
      summary: insight.detail,
      status: "todo",
      priority,
      assignee: null,
      tags: ["map", insight.kind],
      progress: 0,
      comments: 0,
      position: boardTasks.length,
      updatedAt: "только что",
      aiGenerated: true,
    };
    saveTasks([...boardTasks, task]);
    setToast(`${key} добавлена в канбан: «${insight.action}»`);
  }

  function isEdgeFocused(edge: MapEdge) {
    if (!showEdges) return false;
    if (matchSet) return matchSet.has(edge.sourceId) || matchSet.has(edge.targetId);
    if (activeRoute) return routeSet.has(edge.sourceId) && routeSet.has(edge.targetId);
    if (tourStep && tourSet.size > 0) {
      return tourSet.has(edge.sourceId) && tourSet.has(edge.targetId);
    }
    if (blast) return blastSet.has(edge.sourceId) && blastSet.has(edge.targetId);
    return edge.sourceId === selectedId || edge.targetId === selectedId;
  }

  function isNodeDimmed(node: MapNode) {
    if (matchSet && !matchSet.has(node.id)) return true;
    if (focusSet && !focusSet.has(node.id)) return true;
    if (riskOnly && node.risk < 48) return true;
    return false;
  }

  const selectedEdges = selected
    ? map.edges.filter(
        (edge) =>
          edge.sourceId === selected.id || edge.targetId === selected.id,
      )
    : [];
  const selectedRoutes = selected
    ? map.routes.filter((route) => route.nodeIds.includes(selected.id))
    : [];

  const riskyCount = map.nodes.filter(
    (node) => node.health === "fragile" || node.health === "broken",
  ).length;

  return (
    <div className={cn("min-w-0 space-y-4", embedded && "space-y-3")}>
      {toast && (
        <div
          role="status"
          className="nf-reveal flex items-center gap-2 rounded-xl border border-accent-emerald/25 bg-accent-emerald/10 px-3 py-2 text-xs text-accent-emerald"
        >
          <Check className="size-3.5 shrink-0" />
          <span className="min-w-0 wrap-anywhere">{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
          <div className="space-y-3 border-b border-border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:max-w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Найти модуль, путь, тег…"
                  aria-label="Найти узел на карте"
                  className="h-8 w-full rounded-lg border border-border bg-surface-2 pl-8 pr-3 text-xs text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-border"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  size="sm"
                  variant={mode === "impact" ? "default" : "secondary"}
                  onClick={toggleImpact}
                  aria-pressed={mode === "impact"}
                >
                  <Crosshair className="size-3.5" />
                  Симулятор удара
                </Button>
                <Button
                  size="sm"
                  variant={tourIndex !== null ? "default" : "secondary"}
                  onClick={() => goTour(tourIndex !== null ? null : 0)}
                  aria-pressed={tourIndex !== null}
                >
                  <Compass className="size-3.5" />
                  Экскурсия
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowEdges((value) => !value)}
                  aria-pressed={showEdges}
                >
                  Связи
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setRiskOnly((value) => !value)}
                  aria-pressed={riskOnly}
                >
                  Риск ≥ 48
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-muted-foreground/70">
                <RouteIcon className="size-3" />
                Маршруты
              </span>
              {map.routes.map((route) => {
                const active = activeRouteId === route.id;
                return (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => pickRoute(route)}
                    aria-pressed={active}
                    title={route.description}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] transition",
                      active
                        ? "border-foreground/20 bg-surface-2 text-foreground"
                        : "border-border bg-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span
                      className="size-1.5 rounded-full"
                      style={{ backgroundColor: toneColor[route.tone] }}
                    />
                    {route.name}
                  </button>
                );
              })}
              {activeRouteId && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveRouteId(null);
                    setTourIndex(null);
                  }}
                  className="rounded-md px-2 py-1 text-[10px] text-muted-foreground underline-offset-2 hover:underline"
                >
                  сбросить
                </button>
              )}
            </div>

            {tourStep && (
              <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    <Compass className="size-3.5 text-accent-ink" />
                    Экскурсия · {(tourIndex ?? 0) + 1}/{tourSteps.length}
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground">
                    {tourStep.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                    {tourStep.detail}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label="Предыдущий шаг"
                    onClick={() => goTour(Math.max(0, (tourIndex ?? 0) - 1))}
                    disabled={tourIndex === 0}
                  >
                    <ChevronLeft className="size-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label="Следующий шаг"
                    onClick={() =>
                      goTour(Math.min(tourSteps.length - 1, (tourIndex ?? 0) + 1))
                    }
                    disabled={tourIndex === tourSteps.length - 1}
                  >
                    <ChevronRight className="size-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Закрыть экскурсию"
                    onClick={() => goTour(null)}
                  >
                    <X className="size-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="nf-map-grid nf-no-scrollbar relative overflow-x-auto">
            <div className="pointer-events-none absolute inset-0 nf-blueprint opacity-[0.03]" />
            <svg
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              className="relative h-auto w-full"
              style={{ minWidth: Math.min(layout.width, 1100) }}
              role="group"
              aria-label={`Карта проекта ${map.project.name}`}
            >
              <title>Карта проекта {map.project.name}</title>
              <defs>
                {(Object.keys(edgeColor) as MapEdgeKind[]).map((kind) => (
                  <marker
                    key={kind}
                    id={`map-arrow-${kind}`}
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill={edgeColor[kind]} />
                  </marker>
                ))}
                <filter
                  id="map-node-shadow"
                  x="-30%"
                  y="-40%"
                  width="160%"
                  height="190%"
                >
                  <feDropShadow
                    dx="0"
                    dy="5"
                    stdDeviation="5"
                    floodColor="var(--foreground)"
                    floodOpacity="0.22"
                  />
                </filter>
              </defs>

              <g>
                {map.districts.map((district) => {
                  const box = layout.districts[district.id];
                  if (!box) return null;
                  const districtNodes = map.nodes.filter(
                    (node) => node.districtId === district.id,
                  );
                  const maxRisk = Math.max(
                    0,
                    ...districtNodes.map((node) => node.risk),
                  );
                  const active = selected?.districtId === district.id;
                  return (
                    <g key={district.id}>
                      <title>{district.summary}</title>
                      <rect
                        x={box.x}
                        y={box.y}
                        width={box.width}
                        height={box.height}
                        rx="16"
                        fill="var(--surface-2)"
                        fillOpacity={active ? 0.78 : 0.42}
                        stroke="var(--border)"
                        strokeWidth="1"
                      />
                      <line
                        x1={box.x + 14}
                        x2={box.x + box.width - 14}
                        y1={box.y + 38}
                        y2={box.y + 38}
                        stroke="var(--border)"
                        strokeWidth="1"
                      />
                      <circle
                        cx={box.x + 22}
                        cy={box.y + 23}
                        r="4"
                        fill={toneColor[district.tone]}
                      />
                      <text
                        x={box.x + 32}
                        y={box.y + 26}
                        fontSize="11"
                        fontWeight="600"
                        fill="var(--foreground)"
                      >
                        {district.label}
                      </text>
                      <text
                        x={box.x + box.width - 14}
                        y={box.y + 26}
                        textAnchor="end"
                        fontSize="8"
                        fontFamily="ui-monospace, monospace"
                        fill="var(--muted-foreground)"
                      >
                        {box.nodeIds.length} · риск {maxRisk}
                      </text>
                    </g>
                  );
                })}
              </g>

              <g>
                {map.edges.map((edge) => {
                  const source = layout.nodes[edge.sourceId];
                  const target = layout.nodes[edge.targetId];
                  if (!source || !target) return null;
                  const geometry = edgeGeometry(source, target);
                  if (!geometry) return null;
                  const focused = isEdgeFocused(edge);
                  const color = edgeColor[edge.kind];
                  const flowing =
                    focused && (activeRoute !== null || tourStep !== null);
                  return (
                    <g
                      key={edge.id}
                      opacity={!showEdges ? 0 : focused ? 0.95 : 0.12}
                    >
                      <path
                        d={geometry.path}
                        fill="none"
                        stroke={color}
                        strokeWidth={focused ? 1.9 : 1.1}
                        strokeDasharray={
                          edge.kind === "depends"
                            ? "4 4"
                            : edge.kind === "tests"
                              ? "2 3"
                              : edge.kind === "documents"
                                ? "1 4"
                                : undefined
                        }
                        markerEnd={`url(#map-arrow-${edge.kind})`}
                        className={cn(flowing && "nf-map-edge-flow")}
                      />
                      {focused &&
                        (activeRoute !== null ||
                          tourStep !== null ||
                          mode === "impact") && (
                          <text
                            x={geometry.labelX}
                            y={geometry.labelY}
                            textAnchor="middle"
                            fontSize="7.5"
                            fill={color}
                            className="pointer-events-none select-none"
                          >
                            {edge.label ?? edgeKindLabels[edge.kind]}
                          </text>
                        )}
                    </g>
                  );
                })}
              </g>

              <g>
                {map.nodes.map((node, index) => {
                  const position = layout.nodes[node.id];
                  if (!position) return null;
                  const active = node.id === selectedId;
                  const dimmed = isNodeDimmed(node);
                  const health = healthColor[node.health];
                  const affected = affectedSet.has(node.id);
                  const shield =
                    blast?.shields.some((item) => item.id === node.id) ?? false;
                  const stroke = active
                    ? "var(--accent-ink)"
                    : affected
                      ? "var(--accent-rose)"
                      : shield
                        ? "var(--accent-emerald)"
                        : health;

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${position.x} ${position.y})`}
                      onClick={() => chooseNode(node.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          chooseNode(node.id);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-pressed={active}
                      aria-label={`${node.label}, ${nodeKindLabels[node.kind]}, риск ${node.risk}`}
                      className="nf-graph-node cursor-pointer outline-none"
                      opacity={dimmed ? 0.2 : 1}
                      style={{
                        animationDelay: `${Math.min(index, 12) * 18}ms`,
                      }}
                    >
                      {active && (
                        <rect
                          x={-position.width / 2 - 4}
                          y={-position.height / 2 - 4}
                          width={position.width + 8}
                          height={position.height + 8}
                          rx="15"
                          fill="none"
                          stroke="var(--accent-ink)"
                          strokeWidth="1.4"
                          strokeDasharray="4 4"
                          opacity="0.8"
                        />
                      )}
                      {(affected || shield) && (
                        <rect
                          x={-position.width / 2 - 3}
                          y={-position.height / 2 - 3}
                          width={position.width + 6}
                          height={position.height + 6}
                          rx="14"
                          fill={
                            shield
                              ? "var(--accent-emerald)"
                              : "var(--accent-rose)"
                          }
                          fillOpacity="0.06"
                          stroke={
                            shield
                              ? "var(--accent-emerald)"
                              : "var(--accent-rose)"
                          }
                          strokeWidth="1"
                          strokeDasharray="3 3"
                          className={affected ? "nf-map-ripple" : undefined}
                        />
                      )}
                      <rect
                        x={-position.width / 2}
                        y={-position.height / 2}
                        width={position.width}
                        height={position.height}
                        rx="12"
                        fill="var(--card)"
                        stroke={stroke}
                        strokeWidth={active ? 1.8 : 1.1}
                        filter="url(#map-node-shadow)"
                      />
                      <circle
                        cx={-position.width / 2 + 12}
                        cy={-11}
                        r="3"
                        fill={health}
                      />
                      <text
                        x={-position.width / 2 + 20}
                        y={-8}
                        fontSize="7.2"
                        fontFamily="ui-monospace, monospace"
                        letterSpacing="0.04em"
                        fill="var(--muted-foreground)"
                      >
                        {nodeKindLabels[node.kind].toUpperCase()}
                      </text>
                      <text
                        x={position.width / 2 - 10}
                        y={-8}
                        textAnchor="end"
                        fontSize="7.5"
                        fontFamily="ui-monospace, monospace"
                        fill={health}
                      >
                        {node.risk}
                      </text>
                      <text
                        x={-position.width / 2 + 10}
                        y={12}
                        fontSize="11"
                        fontWeight="500"
                        fill="var(--foreground)"
                      >
                        {truncate(node.label, 25)}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-[10px] text-muted-foreground">
            <div className="flex flex-wrap items-center gap-3">
              <span>{map.nodes.length} узлов</span>
              <span>{map.edges.length} связей</span>
              <span>{map.routes.length} маршрутов</span>
              <span className="text-accent-rose">
                {riskyCount} в зоне риска
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(Object.keys(edgeKindLabels) as MapEdgeKind[]).map((kind) => (
                <span key={kind} className="inline-flex items-center gap-1">
                  <span
                    className="h-px w-3"
                    style={{ backgroundColor: edgeColor[kind] }}
                  />
                  {edgeKindLabels[kind]}
                </span>
              ))}
            </div>
          </div>
        </section>

        <aside className="min-w-0 rounded-xl border border-border bg-card p-5">
          {blast && selected ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Симулятор удара
                </span>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => setMode("explore")}
                >
                  <X className="size-3" />
                  Выйти
                </Button>
              </div>
              <div className="mt-4 flex items-start gap-3">
                <div
                  className={cn(
                    "flex size-16 shrink-0 flex-col items-center justify-center rounded-xl border bg-surface-2",
                    blast.score >= 75
                      ? "border-accent-rose/30 text-accent-rose"
                      : blast.score >= 55
                        ? "border-accent-amber/30 text-accent-amber"
                        : "border-border text-foreground",
                  )}
                >
                  <span className="text-2xl font-medium tabular-nums">
                    {blast.score}
                  </span>
                  <span className="text-[9px] text-muted-foreground">риск</span>
                </div>
                <div className="min-w-0">
                  <p
                    className={cn(
                      "text-[11px] font-medium",
                      blast.score >= 55 ? "text-accent-rose" : "text-accent-amber",
                    )}
                  >
                    {blast.verdict}
                  </p>
                  <h2 className="mt-1 text-base font-medium leading-5 tracking-tight text-foreground">
                    {selected.label}
                  </h2>
                  {selected.path && (
                    <p className="mt-1 font-mono text-[10px] text-muted-foreground wrap-anywhere">
                      {selected.path}
                    </p>
                  )}
                </div>
              </div>

              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Если изменить этот узел, изменения почувствуют:
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                {[
                  { label: "модулей", value: blast.affected.length },
                  { label: "маршрутов", value: blast.routes.length },
                  { label: "щитов", value: blast.shields.length },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg border border-border bg-surface-2 px-2 py-2"
                  >
                    <p className="text-lg font-medium tabular-nums text-foreground">
                      {item.value}
                    </p>
                    <p className="text-[9px] text-muted-foreground">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>

              {blast.affected.length > 0 && (
                <div className="mt-4">
                  <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/70">
                    <AlertTriangle className="size-3" />
                    Заденет
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {blast.affected.slice(0, 6).map((node) => (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => chooseNode(node.id)}
                        className="flex w-full items-center gap-2 rounded-lg border border-accent-rose/20 bg-accent-rose/[0.05] px-2.5 py-2 text-left transition hover:bg-accent-rose/10"
                      >
                        <span className="size-1.5 shrink-0 rounded-full bg-accent-rose" />
                        <span className="min-w-0 flex-1 truncate text-[10px] text-foreground/90">
                          {node.label}
                        </span>
                        <span className="shrink-0 font-mono text-[9px] text-accent-rose">
                          {node.risk}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {blast.shields.length > 0 && (
                <div className="mt-4">
                  <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/70">
                    <ShieldCheck className="size-3 text-accent-emerald" />
                    Щиты
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {blast.shields.map((node) => (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => chooseNode(node.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-accent-emerald/25 bg-accent-emerald/10 px-2 py-1 text-[10px] text-accent-emerald"
                      >
                        <ShieldCheck className="size-3" />
                        {node.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 space-y-2">
                {blast.advice.map((item) => (
                  <p
                    key={item}
                    className="flex gap-2 text-[11px] leading-5 text-muted-foreground"
                  >
                    <Check className="mt-0.5 size-3 shrink-0 text-accent-ink" />
                    <span>{item}</span>
                  </p>
                ))}
              </div>

              <Button
                variant="secondary"
                className="mt-4 w-full"
                onClick={() => setMode("explore")}
              >
                Вернуться к обзору
              </Button>
            </>
          ) : selected ? (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="default">
                  <span
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: healthColor[selected.health] }}
                  />
                  {healthLabels[selected.health]}
                </Badge>
                <Badge variant="default">
                  {nodeKindLabels[selected.kind]}
                </Badge>
                {selected.tags.slice(0, 2).map((tag) => (
                  <Badge key={tag} variant="default">
                    {tag}
                  </Badge>
                ))}
              </div>
              <h2 className="mt-3 text-lg font-medium leading-6 tracking-tight text-foreground">
                {selected.label}
              </h2>
              {selected.path && (
                <p className="mt-1 font-mono text-[10px] text-muted-foreground wrap-anywhere">
                  {selected.path}
                </p>
              )}
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                {selected.description}
              </p>

              <div className="mt-4 rounded-xl border border-border bg-surface-2 p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">Риск изменения</span>
                  <span className="font-mono text-foreground">
                    {selected.risk}/100
                  </span>
                </div>
                <Progress
                  value={selected.risk}
                  className="mt-2"
                  barClassName={
                    selected.risk >= 70
                      ? "bg-accent-rose"
                      : selected.risk >= 50
                        ? "bg-accent-amber"
                        : "bg-accent-emerald"
                  }
                />
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
                  <span>
                    Тестов:{" "}
                    <span className="text-foreground">{selected.tests}</span>
                  </span>
                  <span>
                    Связей:{" "}
                    <span className="text-foreground">
                      {selectedEdges.length}
                    </span>
                  </span>
                  <span>
                    Маршрутов:{" "}
                    <span className="text-foreground">
                      {selectedRoutes.length}
                    </span>
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  className="flex-1"
                  onClick={toggleImpact}
                >
                  <Crosshair className="size-3.5" />
                  Смоделировать удар
                </Button>
                {selectedRoutes[0] && (
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onClick={() => pickRoute(selectedRoutes[0])}
                  >
                    <RouteIcon className="size-3.5" />
                    Маршрут
                  </Button>
                )}
              </div>
              <Button asChild variant="outline" className="mt-2 w-full">
                <Link href={`/pulse?anchor=map:${selected.id}`}>
                  <MessagesSquare className="size-3.5" />
                  Обсудить в Пульсе
                </Link>
              </Button>

              {selectedEdges.length > 0 && (
                <div className="mt-4">
                  <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/70">
                    <Network className="size-3" />
                    Связи узла
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {selectedEdges.slice(0, 8).map((edge) => {
                      const outgoing = edge.sourceId === selected.id;
                      const otherId = outgoing ? edge.targetId : edge.sourceId;
                      const other = map.nodes.find(
                        (node) => node.id === otherId,
                      );
                      if (!other) return null;
                      return (
                        <button
                          key={edge.id}
                          type="button"
                          onClick={() => chooseNode(other.id)}
                          className="flex w-full items-center gap-2 rounded-lg border border-border bg-surface-2 px-2.5 py-2 text-left transition hover:bg-surface-hover"
                        >
                          <span
                            className="size-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: edgeColor[edge.kind] }}
                          />
                          <span className="shrink-0 text-[9px] text-muted-foreground">
                            {outgoing ? "→" : "←"} {edgeKindLabels[edge.kind]}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-[10px] text-foreground/90">
                            {other.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {selectedRoutes.length > 0 && (
                <div className="mt-4">
                  <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/70">
                    <MapPin className="size-3" />
                    В маршрутах
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedRoutes.map((route) => (
                      <button
                        key={route.id}
                        type="button"
                        onClick={() => pickRoute(route)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2 py-1 text-[10px] text-muted-foreground transition hover:text-foreground"
                      >
                        <span
                          className="size-1.5 rounded-full"
                          style={{ backgroundColor: toneColor[route.tone] }}
                        />
                        {route.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-surface-2">
                <Radar className="size-4 text-muted-foreground" />
              </span>
              <h2 className="text-base font-medium text-foreground">
                Выберите узел на карте
              </h2>
              <p className="text-xs leading-5 text-muted-foreground">
                Нажмите на любой модуль, чтобы увидеть его риск, связи и
                маршруты. Или включите «Симулятор удара» и проверьте, что
                заденет изменение.
              </p>
            </div>
          )}
        </aside>
      </div>

      <section className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Sparkles className="size-4 text-accent-ink" />
              Что говорит карта
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Инсайты считаются по маршрутам, связям и риску — воспроизводимо и
              без LLM.
            </p>
          </div>
          <Badge variant="cyan">
            <Radar className="size-3" />
            {map.insights.length} инсайтов
          </Badge>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {map.insights.map((insight) => {
            const Icon = insightIcon[insight.kind];
            return (
              <article
                key={insight.id}
                className="nf-work-card flex min-w-0 flex-col rounded-xl border border-border bg-card p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2"
                    style={{ color: toneColor[insight.tone] }}
                  >
                    <Icon className="size-4" />
                  </span>
                  <Badge
                    variant={
                      insight.kind === "hotspot" || insight.kind === "bottleneck"
                        ? "rose"
                        : insight.kind === "shield"
                          ? "emerald"
                          : "default"
                    }
                  >
                    {insightLabel[insight.kind]}
                  </Badge>
                </div>
                <h3 className="mt-3 text-sm font-medium leading-5 tracking-tight text-foreground">
                  {insight.title}
                </h3>
                <p className="mt-1.5 flex-1 text-[11px] leading-5 text-muted-foreground">
                  {insight.detail}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {insight.nodeId && (
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => {
                        setMode("explore");
                        chooseNode(insight.nodeId ?? "");
                      }}
                    >
                      <MapPin className="size-3" />
                      Показать на карте
                    </Button>
                  )}
                  <Button size="xs" onClick={() => addInsight(insight)}>
                    <Plus className="size-3" />
                    В план
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
