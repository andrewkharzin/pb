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
import { CanvasChrome, CanvasPill } from "@/components/canvas/canvas-chrome";
import { boundsOf, wire } from "@/components/canvas/geometry";
import { useCanvasViewport } from "@/components/canvas/use-canvas-viewport";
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
import { MAP_NODE_H, MAP_NODE_W, layoutProjectMap } from "@/lib/project/map-layout";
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
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const viewport = useCanvasViewport({
    width: layout.width,
    height: layout.height,
  });
  const canvasBounds = useMemo(
    () =>
      boundsOf(
        Object.values(layout.nodes).map((node) => ({ x: node.x, y: node.y })),
        MAP_NODE_W / 2,
        MAP_NODE_H / 2,
      ),
    [layout],
  );
  const fit = viewport.fit;
  useEffect(() => {
    fit(canvasBounds);
  }, [fit, canvasBounds]);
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

  const dock = tourStep ? (
    <div className="nf-canvas-chip flex items-center gap-3 rounded-2xl px-3 py-2.5">
      <Compass className="size-4 shrink-0 text-accent-ink" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          Экскурсия · {(tourIndex ?? 0) + 1}/{tourSteps.length}
        </p>
        <p className="truncate text-[11px] font-medium text-foreground">
          {tourStep.title}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label="Предыдущий шаг"
          onClick={() => goTour(Math.max(0, (tourIndex ?? 0) - 1))}
          disabled={tourIndex === 0}
          className="flex size-8 items-center justify-center rounded-xl border border-border bg-surface-2 text-muted-foreground transition hover:text-foreground disabled:opacity-40"
        >
          <ChevronLeft className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label="Следующий шаг"
          onClick={() =>
            goTour(Math.min(tourSteps.length - 1, (tourIndex ?? 0) + 1))
          }
          disabled={tourIndex === tourSteps.length - 1}
          className="flex size-8 items-center justify-center rounded-xl border border-border bg-surface-2 text-muted-foreground transition hover:text-foreground disabled:opacity-40"
        >
          <ChevronRight className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label="Закрыть экскурсию"
          onClick={() => goTour(null)}
          className="flex size-8 items-center justify-center rounded-xl border border-border bg-surface-2 text-muted-foreground transition hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  ) : selected ? (
    <div className="nf-canvas-chip flex items-center gap-3 rounded-2xl px-3 py-2.5">
      <span
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: healthColor[selected.health] }}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-medium text-foreground">
          {selected.label}
        </p>
        <p className="truncate font-mono text-[10px] text-muted-foreground">
          {nodeKindLabels[selected.kind]} · риск {selected.risk} ·{" "}
          {healthLabels[selected.health]} · {selectedEdges.length} связей
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          title="Симулятор удара"
          aria-pressed={mode === "impact"}
          onClick={toggleImpact}
          className={cn(
            "flex size-8 items-center justify-center rounded-xl border border-border bg-surface-2 text-muted-foreground transition hover:text-foreground",
            mode === "impact" && "border-foreground/25 text-foreground",
          )}
        >
          <Crosshair className="size-3.5" />
        </button>
        {selectedRoutes[0] && (
          <button
            type="button"
            title={`Маршрут «${selectedRoutes[0].name}»`}
            onClick={() => pickRoute(selectedRoutes[0])}
            className="hidden size-8 items-center justify-center rounded-xl border border-border bg-surface-2 text-muted-foreground transition hover:text-foreground sm:flex"
          >
            <RouteIcon className="size-3.5" />
          </button>
        )}
        <Link
          href={`/pulse?anchor=map:${selected.id}`}
          title="Обсудить в Пульсе"
          className="hidden size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary-hover sm:flex"
        >
          <MessagesSquare className="size-3.5" />
        </Link>
      </div>
    </div>
  ) : (
    <div className="nf-canvas-chip rounded-2xl px-3 py-2.5 text-[11px] text-muted-foreground">
      Нажмите узел на карте — покажем риск, связи и маршруты.
    </div>
  );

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
        <section className="min-w-0">
          <CanvasChrome
            viewport={viewport}
            label={`Карта проекта ${map.project.name}`}
            minHeight={460}
            onFit={() => viewport.fit(canvasBounds)}
            title={
              <div className="nf-canvas-chip mx-auto inline-flex max-w-full items-center gap-2 rounded-xl px-3 py-1.5 text-[11px]">
                <span className="size-1.5 shrink-0 rounded-full bg-accent-ink" />
                <span className="truncate font-medium text-foreground/90">
                  {map.project.name}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {map.project.key}
                </span>
              </div>
            }
            toolbar={
              <>
                <label className="nf-canvas-chip relative flex items-center gap-1.5 rounded-xl py-1.5 pl-2.5 pr-2">
                  <Search className="size-3.5 shrink-0 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Модуль, путь, тег…"
                    aria-label="Найти узел на карте"
                    className="w-28 bg-transparent text-[11px] text-foreground outline-none placeholder:text-muted-foreground/70 sm:w-40"
                  />
                </label>
                <CanvasPill
                  active={mode === "impact"}
                  onClick={toggleImpact}
                  title="Симулятор удара: что заденет изменение"
                >
                  <Crosshair className="size-3.5" />
                  Симулятор
                </CanvasPill>
                <CanvasPill
                  active={tourIndex !== null}
                  onClick={() => goTour(tourIndex !== null ? null : 0)}
                >
                  <Compass className="size-3.5" />
                  Экскурсия
                </CanvasPill>
                <CanvasPill active={showEdges} onClick={() => setShowEdges((value) => !value)}>
                  Связи
                </CanvasPill>
                <CanvasPill active={riskOnly} onClick={() => setRiskOnly((value) => !value)}>
                  Риск ≥ 48
                </CanvasPill>
                <span aria-hidden className="mx-0.5 hidden h-5 w-px bg-border sm:block" />
                {map.routes.map((route) => {
                  const active = activeRouteId === route.id;
                  return (
                    <CanvasPill
                      key={route.id}
                      active={active}
                      onClick={() => pickRoute(route)}
                      title={route.description}
                    >
                      <span
                        className="size-1.5 rounded-full"
                        style={{ backgroundColor: toneColor[route.tone] }}
                      />
                      {route.name}
                    </CanvasPill>
                  );
                })}
                {activeRouteId && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveRouteId(null);
                      setTourIndex(null);
                    }}
                    className="rounded-lg px-1.5 py-1 text-[10px] text-muted-foreground underline-offset-2 hover:underline"
                  >
                    сбросить
                  </button>
                )}
              </>
            }
            actions={
              <div className="nf-canvas-chip flex items-center gap-2 rounded-xl px-2.5 py-1.5 font-mono text-[10px] text-muted-foreground">
                <span>{map.nodes.length} узлов</span>
                <span className="h-3 w-px bg-border" />
                <span className={cn(riskyCount > 0 && "text-accent-rose")}>
                  {riskyCount} в риске
                </span>
              </div>
            }
            legend={
              <>
                {(Object.keys(edgeKindLabels) as MapEdgeKind[]).map((kind) => (
                  <span key={kind} className="inline-flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <span
                      className="h-px w-3.5"
                      style={{ backgroundColor: edgeColor[kind] }}
                    />
                    {edgeKindLabels[kind]}
                  </span>
                ))}
              </>
            }
            hudLeft={[
              `N ${map.nodes.length} · E ${map.edges.length}`,
              `FOCUS ${selected ? truncate(selected.label, 22) : "—"}`,
            ]}
            hudRight={[`ROUTES ${map.routes.length}`, `S ${viewport.zoomPercent}`]}
            dock={dock}
          >
            <svg
              ref={viewport.svgRef}
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              className="block min-h-[440px] w-full"
              style={{ aspectRatio: `${layout.width} / ${layout.height}` }}
              role="group"
              aria-label={`Карта проекта ${map.project.name}`}
            >
              <title>Карта проекта {map.project.name}</title>
              <defs>
                <pattern
                  id="nf-map-dots"
                  width="26"
                  height="26"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="1.4" cy="1.4" r="1.1" fill="var(--canvas-dot)" />
                </pattern>
                {(Object.keys(edgeColor) as MapEdgeKind[]).map((kind) => (
                  <marker
                    key={kind}
                    id={`map-arrow-${kind}`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={edgeColor[kind]} />
                  </marker>
                ))}
                <filter
                  id="map-node-shadow"
                  x="-40%"
                  y="-70%"
                  width="180%"
                  height="260%"
                >
                  <feDropShadow
                    dx="0"
                    dy="8"
                    stdDeviation="8"
                    floodColor="#000000"
                    floodOpacity="0.46"
                  />
                </filter>
                <filter
                  id="map-node-glow"
                  x="-60%"
                  y="-90%"
                  width="220%"
                  height="280%"
                >
                  <feGaussianBlur stdDeviation="6" />
                </filter>
              </defs>

              <g transform={viewport.transform}>
                <rect
                  x={-4000}
                  y={-4000}
                  width={8000}
                  height={8000}
                  fill="url(#nf-map-dots)"
                />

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
                    const tone = toneColor[district.tone];
                    return (
                      <g key={district.id} className="nf-canvas-node">
                        <title>{district.summary}</title>
                        <rect
                          x={box.x}
                          y={box.y}
                          width={box.width}
                          height={box.height}
                          rx="18"
                          fill="var(--surface-2)"
                          fillOpacity={active ? 0.55 : 0.3}
                          stroke={active ? tone : "var(--border)"}
                          strokeOpacity={active ? 0.5 : 1}
                          strokeWidth="1"
                        />
                        <path
                          d={`M ${box.x} ${box.y + 38} H ${box.x + box.width}`}
                          stroke="var(--border)"
                          strokeWidth="1"
                          strokeDasharray="3 4"
                        />
                        <circle cx={box.x + 20} cy={box.y + 21} r="3.4" fill={tone} />
                        {active && (
                          <circle
                            cx={box.x + 20}
                            cy={box.y + 21}
                            r="6"
                            fill="none"
                            stroke={tone}
                            strokeWidth="1"
                            className="nf-port-live"
                          />
                        )}
                        <text
                          x={box.x + 30}
                          y={box.y + 24}
                          fontSize="11"
                          fontWeight="600"
                          fill="var(--foreground)"
                        >
                          {district.label}
                        </text>
                        <text
                          x={box.x + box.width - 14}
                          y={box.y + 24}
                          textAnchor="end"
                          fontSize="8"
                          fontFamily="ui-monospace, monospace"
                          fill={maxRisk >= 64 ? "var(--accent-rose)" : "var(--muted-foreground)"}
                        >
                          {box.nodeIds.length} · риск {maxRisk}
                        </text>
                      </g>
                    );
                  })}
                </g>

                <g>
                  {map.edges.map((edge, index) => {
                    const source = layout.nodes[edge.sourceId];
                    const target = layout.nodes[edge.targetId];
                    if (!source || !target) return null;
                    const path = wire(
                      { x: source.x, y: source.y },
                      { x: target.x, y: target.y },
                      source.width / 2,
                      source.height / 2,
                    );
                    const focused = isEdgeFocused(edge);
                    const color = edgeColor[edge.kind];
                    const dimmed = !showEdges || (focusSet !== null && !focused);
                    return (
                      <g
                        key={edge.id}
                        className="nf-edge"
                        opacity={dimmed ? 0.08 : focused ? 1 : 0.3}
                      >
                        <path
                          d={path.path}
                          fill="none"
                          stroke={color}
                          strokeWidth={focused ? 1.9 : 1.1}
                          strokeLinecap="round"
                          markerEnd={`url(#map-arrow-${edge.kind})`}
                          className={cn(focused && "nf-edge-flow")}
                          data-fast={focused}
                        />
                        <circle cx={path.x1} cy={path.y1} r={focused ? 2.8 : 2} fill={color} />
                        <circle cx={path.x2} cy={path.y2} r={focused ? 2.8 : 2} fill={color} />
                        {focused && (
                          <>
                            <circle r="2.5" fill={color} className="pointer-events-none">
                              <animateMotion
                                dur="2.7s"
                                begin={`${-(index % 6) * 0.4}s`}
                                repeatCount="indefinite"
                                path={path.path}
                              />
                            </circle>
                            <text
                              x={path.midX}
                              y={path.midY - 6}
                              textAnchor="middle"
                              fontSize="7.5"
                              fill={color}
                              className="pointer-events-none select-none"
                            >
                              {edge.label ?? edgeKindLabels[edge.kind]}
                            </text>
                          </>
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
                    const halfW = position.width / 2;
                    const halfH = position.height / 2;

                    return (
                      <g
                        key={node.id}
                        transform={`translate(${position.x} ${position.y})`}
                      >
                        <g
                          className="nf-canvas-node nf-canvas-card-in cursor-pointer outline-none"
                          data-lift={hoveredId === node.id}
                          opacity={dimmed ? 0.16 : 1}
                          style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}
                          tabIndex={0}
                          role="button"
                          aria-pressed={active}
                          aria-label={`${node.label}, ${nodeKindLabels[node.kind]}, риск ${node.risk}`}
                          onPointerEnter={() => setHoveredId(node.id)}
                          onPointerLeave={() =>
                            setHoveredId((current) =>
                              current === node.id ? null : current,
                            )
                          }
                          onClick={() => {
                            if (viewport.wasPan()) return;
                            chooseNode(node.id);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              chooseNode(node.id);
                            }
                          }}
                        >
                          {(affected || shield) && (
                            <rect
                              x={-halfW - 5}
                              y={-halfH - 5}
                              width={position.width + 10}
                              height={position.height + 10}
                              rx="16"
                              fill={shield ? "var(--accent-emerald)" : "var(--accent-rose)"}
                              fillOpacity="0.07"
                              stroke={shield ? "var(--accent-emerald)" : "var(--accent-rose)"}
                              strokeWidth="1"
                              strokeDasharray="3 3"
                              className={affected ? "nf-map-ripple" : undefined}
                            />
                          )}
                          {active && (
                            <>
                              <rect
                                x={-halfW - 7}
                                y={-halfH - 7}
                                width={position.width + 14}
                                height={position.height + 14}
                                rx="18"
                                fill="none"
                                stroke="var(--accent-ink)"
                                strokeWidth="1.6"
                                filter="url(#map-node-glow)"
                                opacity="0.45"
                              />
                              <rect
                                x={-halfW - 5}
                                y={-halfH - 5}
                                width={position.width + 10}
                                height={position.height + 10}
                                rx="16"
                                fill="none"
                                stroke="var(--accent-ink)"
                                strokeWidth="1.3"
                                strokeDasharray="5 5"
                                className="nf-focus-ring"
                                opacity="0.9"
                              />
                            </>
                          )}
                          <rect
                            x={-halfW}
                            y={-halfH}
                            width={position.width}
                            height={position.height}
                            rx="13"
                            fill="var(--canvas-card)"
                            stroke={stroke}
                            strokeWidth={active ? 1.7 : 1}
                            filter="url(#map-node-shadow)"
                          />
                          <path
                            d={`M ${-halfW + 13} ${-halfH} H ${halfW - 13} A 13 13 0 0 1 ${halfW} ${
                              -halfH + 13
                            } V ${-halfH + 16} H ${-halfW} V ${-halfH + 13} A 13 13 0 0 1 ${
                              -halfW + 13
                            } ${-halfH} Z`}
                            fill="var(--canvas-card-head)"
                          />
                          <line
                            x1={-halfW}
                            x2={halfW}
                            y1={-halfH + 16}
                            y2={-halfH + 16}
                            stroke="var(--border)"
                            strokeWidth="1"
                          />
                          <circle cx={-halfW + 11} cy={-halfH + 8} r="2.6" fill={health} />
                          <text
                            x={-halfW + 17}
                            y={-halfH + 10.8}
                            fontSize="7.2"
                            fontFamily="ui-monospace, monospace"
                            letterSpacing="0.04em"
                            fill="var(--muted-foreground)"
                          >
                            {nodeKindLabels[node.kind].toUpperCase()}
                          </text>
                          <text
                            x={halfW - 9}
                            y={-halfH + 10.8}
                            textAnchor="end"
                            fontSize="7.5"
                            fontFamily="ui-monospace, monospace"
                            fill={health}
                          >
                            {affected ? "· blast" : `risk ${node.risk}`}
                          </text>
                          <text
                            x={-halfW + 10}
                            y={13}
                            fontSize="11"
                            fontWeight="500"
                            fill="var(--foreground)"
                          >
                            {truncate(node.label, 25)}
                          </text>
                          <circle
                            cx={-halfW - 3}
                            cy={0}
                            r={active ? 3.2 : 2.3}
                            fill="var(--canvas-card)"
                            stroke={stroke}
                            strokeWidth="1.3"
                          />
                          <circle
                            cx={halfW + 3}
                            cy={0}
                            r={active ? 3.2 : 2.3}
                            fill={active ? stroke : "var(--canvas-card)"}
                            stroke={stroke}
                            strokeWidth="1.3"
                          />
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
              Тянем полотно — двигаем · колесо — масштаб · маршруты и удар
              подсвечивают путь
            </span>
            <span>
              {map.nodes.length} узлов · {map.edges.length} связей ·{" "}
              {map.routes.length} маршрутов
            </span>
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
