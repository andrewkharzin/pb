import type { AreaKind, RepoAnalysis } from "@/lib/repo/analyze";

/* ============================================================
   Карта проекта — архитектурный атлас репозитория.

   После импорта репозитория строится не просто список папок,
   а граф областей и модулей:
   - районы (districts) — крупные части проекта;
   - узлы (nodes) — модули, сервисы, хранилища, тесты;
   - связи (edges) — кто кого вызывает, читает и проверяет;
   - маршруты (routes) — сквозные сценарии через карту;
   - инсайты — узкие места, хрупкие мосты, горячие точки и щиты.

   Всё детерминировано: один и тот же репозиторий всегда даёт
   одну и ту же карту. В демо-режиме это заменяет тяжёлый
   статический анализ, но контракт данных уже готов под бэкенд.
   ============================================================ */

export type MapTone =
  | "cyan"
  | "violet"
  | "emerald"
  | "amber"
  | "rose"
  | "indigo"
  | "slate";

export type MapHealth = "healthy" | "watch" | "fragile" | "broken";

export type MapNodeKind =
  | "entry"
  | "module"
  | "service"
  | "store"
  | "test"
  | "doc"
  | "infra";

export type MapEdgeKind =
  | "calls"
  | "reads"
  | "tests"
  | "deploys"
  | "documents"
  | "depends";

export type MapDistrict = {
  id: string;
  label: string;
  summary: string;
  kind: AreaKind | "core" | "ai" | "git";
  tone: MapTone;
};

export type MapNode = {
  id: string;
  districtId: string;
  label: string;
  path?: string;
  kind: MapNodeKind;
  description: string;
  /** 0–100: чем выше, тем опаснее трогать узел без проверки. */
  risk: number;
  health: MapHealth;
  /** Визуальный вес: чем важнее узел, тем крупнее подпись. */
  weight: number;
  tests: number;
  tags: string[];
};

export type MapEdge = {
  id: string;
  sourceId: string;
  targetId: string;
  kind: MapEdgeKind;
  label?: string;
};

export type MapRoute = {
  id: string;
  name: string;
  description: string;
  nodeIds: string[];
  tone: MapTone;
};

export type MapInsightKind =
  | "bottleneck"
  | "bridge"
  | "hotspot"
  | "island"
  | "shield";

export type MapInsight = {
  id: string;
  kind: MapInsightKind;
  title: string;
  detail: string;
  nodeId?: string;
  edgeId?: string;
  tone: MapTone;
  /** Готовая формулировка задачи для канбана. */
  action: string;
};

export type ProjectMap = {
  version: 1;
  source: "repo" | "demo";
  project: { name: string; key: string; repo: string; host: string };
  summary: string;
  districts: MapDistrict[];
  nodes: MapNode[];
  edges: MapEdge[];
  routes: MapRoute[];
  insights: MapInsight[];
};

export type MapGraph = Pick<ProjectMap, "districts" | "nodes" | "edges" | "routes">;

export type BlastRadius = {
  nodeId: string;
  affected: MapNode[];
  affectedIds: string[];
  routes: MapRoute[];
  shields: MapNode[];
  score: number;
  verdict: string;
  advice: string[];
};

export const nodeKindLabels: Record<MapNodeKind, string> = {
  entry: "точка входа",
  module: "модуль",
  service: "сервис",
  store: "хранилище",
  test: "тест",
  doc: "документ",
  infra: "инфраструктура",
};

export const edgeKindLabels: Record<MapEdgeKind, string> = {
  calls: "вызывает",
  reads: "читает",
  tests: "проверяет",
  deploys: "запускает",
  documents: "описывает",
  depends: "зависит",
};

export const healthLabels: Record<MapHealth, string> = {
  healthy: "в порядке",
  watch: "наблюдать",
  fragile: "хрупкий",
  broken: "болеет",
};

const healthFor = (risk: number): MapHealth =>
  risk < 32 ? "healthy" : risk < 52 ? "watch" : risk < 72 ? "fragile" : "broken";

function stableHash(text: string) {
  let hash = 0;
  for (const char of text) {
    hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  }
  return hash;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const titleCase = (value: string) =>
  value
    .split(/[._-]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");

const slug = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const areaTone: Record<AreaKind, MapTone> = {
  frontend: "cyan",
  backend: "violet",
  data: "emerald",
  infra: "amber",
  mobile: "indigo",
  docs: "slate",
  tests: "rose",
};

const areaNodeKind: Record<AreaKind, MapNodeKind> = {
  frontend: "module",
  backend: "service",
  data: "store",
  infra: "infra",
  mobile: "module",
  docs: "doc",
  tests: "test",
};

const entryLabel: Partial<Record<AreaKind, string>> = {
  frontend: "app",
  backend: "api",
  infra: "ci",
};

/* ---------- Анализ карты: инсайты ---------- */

function edgeTone(kind: MapEdgeKind): MapTone {
  switch (kind) {
    case "calls":
      return "cyan";
    case "reads":
      return "emerald";
    case "tests":
      return "rose";
    case "deploys":
      return "amber";
    case "documents":
      return "slate";
    default:
      return "violet";
  }
}

export function analyzeProjectMap(map: MapGraph): MapInsight[] {
  const nodeById = new Map(map.nodes.map((node) => [node.id, node]));
  const districtById = new Map(map.districts.map((district) => [district.id, district]));
  const insights: MapInsight[] = [];

  const routesByNode = new Map<string, MapRoute[]>();
  for (const route of map.routes) {
    for (const id of new Set(route.nodeIds)) {
      const list = routesByNode.get(id) ?? [];
      list.push(route);
      routesByNode.set(id, list);
    }
  }

  const byRisk = [...map.nodes].sort(
    (a, b) => b.risk - a.risk || a.id.localeCompare(b.id),
  );
  const hotspot = byRisk[0];

  const bottlenecks = map.nodes
    .map((node) => ({ node, routes: routesByNode.get(node.id) ?? [] }))
    .filter(({ routes }) => routes.length >= 2)
    .sort(
      (a, b) =>
        b.routes.length - a.routes.length ||
        b.node.risk - a.node.risk ||
        a.node.id.localeCompare(b.node.id),
    );
  const bottleneck =
    bottlenecks.find(({ node }) => node.id !== hotspot?.id) ?? bottlenecks[0];

  if (bottleneck) {
    const { node, routes } = bottleneck;
    insights.push({
      id: `bottleneck-${node.id}`,
      kind: "bottleneck",
      tone: "amber",
      nodeId: node.id,
      title: `Узкое место: ${node.label}`,
      detail: `Через узел проходят ${routes.length} ${routes.length === 3 ? "маршрута" : "маршрутов"} (${routes
        .map((route) => route.name)
        .join(", ")}). Одно изменение здесь чувствуют почти все сценарии.`,
      action: `Защитить «${node.label}»: контракт и регрессионные тесты`,
    });
  }

  if (hotspot && hotspot.risk >= 48) {
    insights.push({
      id: `hotspot-${hotspot.id}`,
      kind: "hotspot",
      tone: "rose",
      nodeId: hotspot.id,
      title: `Горячая точка: ${hotspot.label}`,
      detail: `Риск ${hotspot.risk}/100, тестов ${hotspot.tests}. ${hotspot.risk >= 70
        ? "Изменения здесь чаще всего ломают соседние модули — начните с наблюдаемости и тестов."
        : "Узел уже требует внимания: закрепите контракт до следующей правки."}`,
      action: `Снизить риск в «${hotspot.label}»: тесты и мониторинг`,
    });
  }

  const pairCounts = new Map<string, number>();
  const crossEdges: { edge: MapEdge; source: MapNode; target: MapNode; pair: string }[] = [];
  for (const edge of map.edges) {
    const source = nodeById.get(edge.sourceId);
    const target = nodeById.get(edge.targetId);
    if (!source || !target || source.districtId === target.districtId) continue;
    const pair = [source.districtId, target.districtId].sort().join("↔");
    pairCounts.set(pair, (pairCounts.get(pair) ?? 0) + 1);
    crossEdges.push({ edge, source, target, pair });
  }
  const bridges = crossEdges
    .filter(({ pair }) => pairCounts.get(pair) === 1)
    .sort((a, b) => {
      const routeScore = (item: typeof a) =>
        (routesByNode.get(item.source.id)?.length ?? 0) +
        (routesByNode.get(item.target.id)?.length ?? 0);
      return (
        routeScore(b) - routeScore(a) ||
        b.edge.kind.localeCompare(a.edge.kind) ||
        a.edge.id.localeCompare(b.edge.id)
      );
    });
  const bridge = bridges[0];
  if (bridge) {
    const sourceDistrict = districtById.get(bridge.source.districtId);
    const targetDistrict = districtById.get(bridge.target.districtId);
    insights.push({
      id: `bridge-${bridge.edge.id}`,
      kind: "bridge",
      tone: edgeTone(bridge.edge.kind),
      nodeId: bridge.source.id,
      edgeId: bridge.edge.id,
      title: `Хрупкий мост: ${bridge.source.label} ↔ ${bridge.target.label}`,
      detail: `Единственная связь между областями «${sourceDistrict?.label ?? bridge.source.districtId}» и «${targetDistrict?.label ?? bridge.target.districtId}». Если сломать контракт, вторая половина карты потеряет контекст.`,
      action: `Закрепить контракт «${bridge.source.label} → ${bridge.target.label}»`,
    });
  }

  const shield = map.nodes
    .filter((node) => node.kind === "test")
    .map((node) => ({
      node,
      covered: map.edges.filter(
        (edge) => edge.kind === "tests" && edge.sourceId === node.id,
      ).length,
    }))
    .sort(
      (a, b) =>
        b.covered - a.covered ||
        b.node.tests - a.node.tests ||
        a.node.id.localeCompare(b.node.id),
    )[0];
  if (shield && shield.covered > 0) {
    insights.push({
      id: `shield-${shield.node.id}`,
      kind: "shield",
      tone: "emerald",
      nodeId: shield.node.id,
      title: `Щит: ${shield.node.label}`,
      detail: `Проверяет ${shield.covered} ${shield.covered === 1 ? "узел" : "узла"} карты. Это ваша страховка перед смелыми изменениями: прогоняйте этот слой первым.`,
      action: `Расширить проверки вокруг «${shield.node.label}»`,
    });
  }

  const linked = new Set(map.edges.flatMap((edge) => [edge.sourceId, edge.targetId]));
  const island = map.nodes.find((node) => !linked.has(node.id));
  if (island && insights.length < 5) {
    insights.push({
      id: `island-${island.id}`,
      kind: "island",
      tone: "slate",
      nodeId: island.id,
      title: `Остров: ${island.label}`,
      detail: "У узла нет видимых связей с остальной картой. Либо это точка расширения, либо забытый код — проверьте вручную.",
      action: `Проверить связь «${island.label}» с картой проекта`,
    });
  }

  return insights;
}

/* ---------- Симулятор удара: что заденет изменение ---------- */

export function blastRadius(map: MapGraph, nodeId: string): BlastRadius {
  const nodeById = new Map(map.nodes.map((node) => [node.id, node]));
  const node = nodeById.get(nodeId);
  if (!node) {
    return {
      nodeId,
      affected: [],
      affectedIds: [],
      routes: [],
      shields: [],
      score: 0,
      verdict: "Узел не найден",
      advice: [],
    };
  }

  const dependents = new Map<string, string[]>();
  for (const edge of map.edges) {
    if (edge.kind === "tests" || edge.kind === "documents") continue;
    const list = dependents.get(edge.targetId) ?? [];
    list.push(edge.sourceId);
    dependents.set(edge.targetId, list);
  }

  const seen = new Set<string>([nodeId]);
  const queue = [nodeId];
  while (queue.length) {
    const current = queue.shift();
    if (!current) break;
    for (const dependent of dependents.get(current) ?? []) {
      if (seen.has(dependent)) continue;
      seen.add(dependent);
      queue.push(dependent);
    }
  }

  const affectedIds = [...seen].filter((id) => id !== nodeId);
  const affected = affectedIds
    .map((id) => nodeById.get(id))
    .filter((item): item is MapNode => Boolean(item));

  const routes = map.routes.filter((route) =>
    route.nodeIds.some((id) => seen.has(id)),
  );

  const shields = map.nodes.filter(
    (item) =>
      item.kind === "test" &&
      map.edges.some(
        (edge) =>
          edge.kind === "tests" &&
          edge.sourceId === item.id &&
          seen.has(edge.targetId),
      ),
  );

  const score = clamp(
    Math.round(
      18 +
        affected.length * 8 +
        routes.length * 11 +
        node.risk * 0.35 -
        shields.length * 9 -
        Math.min(12, node.tests * 3),
    ),
    5,
    99,
  );

  const verdict =
    score >= 75
      ? "Критичный радиус"
      : score >= 55
        ? "Широкий радиус"
        : score >= 35
          ? "Заметный радиус"
          : "Локальное изменение";

  const advice: string[] = [];
  if (affected.length === 0) {
    advice.push("Изменение изолировано: зависимых модулей вверх по графу нет.");
  } else {
    advice.push(
      `Заденет ${affected.length} ${affected.length === 1 ? "модуль" : affected.length < 5 ? "модуля" : "модулей"}: ${affected
        .slice(0, 3)
        .map((item) => item.label)
        .join(", ")}${affected.length > 3 ? "…" : ""}.`,
    );
  }
  if (routes.length) {
    advice.push(
      `Задеты маршруты: ${routes.map((route) => route.name).join(", ")}. Прогоните их сценарии до merge.`,
    );
  }
  if (shields.length) {
    advice.push(
      `Щиты рядом: ${shields.map((item) => item.label).join(", ")} — начните проверку с них.`,
    );
  } else {
    advice.push("Тестов вокруг узла не видно — сначала закрепите контракт, потом меняйте код.");
  }
  if (node.risk >= 60) {
    advice.push("Узел уже в зоне риска: разбейте изменение на маленькие шаги.");
  }
  if (affected.length >= 3) {
    advice.push("Сократите радиус: вынесите контракт или интерфейс между зависимыми модулями.");
  }

  return {
    nodeId,
    affected,
    affectedIds,
    routes,
    shields,
    score,
    verdict,
    advice: advice.slice(0, 4),
  };
}

/* ---------- Построение карты из результата анализа репозитория ---------- */

function addNode(
  nodes: MapNode[],
  source: RepoAnalysis,
  district: MapDistrict,
  node: Omit<MapNode, "districtId" | "risk" | "health" | "weight" | "tests"> & {
    risk?: number;
    tests?: number;
    weight?: number;
  },
) {
  const hash = stableHash(`${source.source.url}:${node.id}`);
  const baseRisk =
    20 +
    (hash % 42) +
    (node.kind === "entry" ? 12 : node.kind === "store" ? 9 : 0) -
    (node.kind === "test" || node.kind === "doc" ? 20 : 0) +
    (district.kind === "frontend" || district.kind === "backend" ? 4 : 0);
  const risk = clamp(node.risk ?? baseRisk, 8, 92);
  const tests =
    node.tests ??
    (node.kind === "test" ? 3 + (hash % 4) : node.kind === "doc" ? 0 : hash % 4);
  nodes.push({
    ...node,
    districtId: district.id,
    risk,
    health: healthFor(risk),
    weight: node.weight ?? 2 + (hash % 4),
    tests,
  });
}

export function buildProjectMap(analysis: RepoAnalysis): ProjectMap {
  const repoName = analysis.source.name;
  const projectName = titleCase(repoName) || repoName;
  const letters = repoName.replace(/[^a-z]/gi, "").toUpperCase();
  const key = letters.length >= 3 ? letters.slice(0, 5) : (letters + "REP").slice(0, 3);

  const districts: MapDistrict[] = analysis.areas.map((area) => ({
    id: area.kind,
    label: area.label,
    summary: area.summary,
    kind: area.kind,
    tone: areaTone[area.kind],
  }));

  const nodes: MapNode[] = [];
  const nodesByDistrict = new Map<string, MapNode[]>();

  for (const area of analysis.areas) {
    const district = districts.find((item) => item.id === area.kind);
    if (!district) continue;
    const before = nodes.length;

    const entryName = entryLabel[area.kind];
    if (entryName) {
      addNode(nodes, analysis, district, {
        id: `${area.kind}-entry`,
        label: `${repoName}/${entryName}`,
        path:
          area.kind === "frontend"
            ? "src/app"
            : area.kind === "backend"
              ? "src/api"
              : ".github/workflows",
        kind: "entry",
        description: `Точка входа области «${area.label}». Через неё проходят запросы и изменения, поэтому она чаще остальных попадает в маршруты.`,
        tags: [area.kind, "entry"],
      });
    }

    const modules = area.modules.slice(0, 3);
    for (const moduleName of modules) {
      addNode(nodes, analysis, district, {
        id: `${area.kind}-${slug(moduleName) || "module"}`,
        label: moduleName,
        path: `${area.kind}/${moduleName}`,
        kind: areaNodeKind[area.kind],
        description: `${area.summary} Модуль «${moduleName}» — часть области «${area.label}»; его изменения видны соседям по графу.`,
        tags: [area.kind, areaNodeKind[area.kind]],
      });
    }

    if (nodes.length === before) {
      addNode(nodes, analysis, district, {
        id: `${area.kind}-core`,
        label: area.label,
        path: area.kind,
        kind: areaNodeKind[area.kind],
        description: area.summary,
        tags: [area.kind],
      });
    }

    nodesByDistrict.set(
      area.kind,
      nodes.filter((node) => node.districtId === area.kind),
    );
  }

  const edges: MapEdge[] = [];
  const edgeKeys = new Set<string>();
  const link = (
    sourceId: string | undefined,
    targetId: string | undefined,
    kind: MapEdgeKind,
    label?: string,
  ) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    if (!nodes.some((node) => node.id === sourceId)) return;
    if (!nodes.some((node) => node.id === targetId)) return;
    const dedupe = `${sourceId}:${targetId}:${kind}`;
    if (edgeKeys.has(dedupe)) return;
    edgeKeys.add(dedupe);
    edges.push({
      id: `e${edges.length + 1}`,
      sourceId,
      targetId,
      kind,
      label,
    });
  };

  const first = (districtId: string) => nodesByDistrict.get(districtId)?.[0];
  const entry = (districtId: string) =>
    nodesByDistrict.get(districtId)?.find((node) => node.kind === "entry") ??
    first(districtId);

  for (const [districtId, districtNodes] of nodesByDistrict) {
    const hub =
      districtNodes.find((node) => node.kind === "entry") ?? districtNodes[0];
    if (!hub) continue;
    const hubEdgeKind: MapEdgeKind =
      districtId === "tests"
        ? "tests"
        : districtId === "docs"
          ? "documents"
          : districtId === "infra" || districtId === "data"
            ? "depends"
            : "calls";
    for (const node of districtNodes) {
      if (node.id === hub.id) continue;
      link(hub.id, node.id, hubEdgeKind);
    }
  }

  const frontendEntry = entry("frontend");
  const mobileEntry = entry("mobile");
  const backendEntry = entry("backend");
  const dataEntry = first("data");
  const infraEntry = first("infra");
  const testsEntry = first("tests");
  const docsEntry = first("docs");

  if (backendEntry) {
    link(frontendEntry?.id, backendEntry.id, "calls");
    link(mobileEntry?.id, backendEntry.id, "calls");
    link(backendEntry.id, dataEntry?.id, "reads");
  } else {
    link(frontendEntry?.id, dataEntry?.id, "reads");
    link(mobileEntry?.id, dataEntry?.id, "reads");
  }
  link(testsEntry?.id, frontendEntry?.id, "tests");
  link(testsEntry?.id, backendEntry?.id, "tests");
  link(testsEntry?.id, dataEntry?.id, "tests");
  link(docsEntry?.id, frontendEntry?.id, "documents");
  link(docsEntry?.id, backendEntry?.id, "documents");
  link(infraEntry?.id, frontendEntry?.id, "deploys");
  link(infraEntry?.id, backendEntry?.id, "deploys");
  link(infraEntry?.id, dataEntry?.id, "deploys");

  if (edges.length === 0 && nodes.length > 1) {
    for (let index = 1; index < Math.min(nodes.length, 5); index++) {
      link(nodes[index].id, nodes[index - 1].id, "depends");
    }
  }

  const routes: MapRoute[] = [];
  const addRoute = (
    id: string,
    name: string,
    description: string,
    nodeIds: (string | undefined)[],
    tone: MapTone,
  ) => {
    const unique = [...new Set(nodeIds.filter((id): id is string => Boolean(id)))];
    if (unique.length < 2) return;
    if (routes.some((route) => route.nodeIds.join(">") === unique.join(">"))) return;
    routes.push({ id, name, description, nodeIds: unique, tone });
  };

  addRoute(
    "route-entry",
    "Первый экран",
    "Путь от точки входа до данных: что происходит, когда пользователь открывает проект.",
    [frontendEntry?.id ?? mobileEntry?.id, backendEntry?.id, dataEntry?.id],
    "cyan",
  );
  addRoute(
    "route-build",
    "Сборка и деплой",
    "Как инфраструктура запускает код и какие области зависят от сборки.",
    [infraEntry?.id, frontendEntry?.id, backendEntry?.id],
    "amber",
  );
  addRoute(
    "route-check",
    "Проверка",
    "Что покрывают тесты и где проходит граница доверия перед релизом.",
    [testsEntry?.id, frontendEntry?.id ?? mobileEntry?.id, backendEntry?.id, dataEntry?.id],
    "emerald",
  );
  if (routes.length === 0 && nodes.length >= 2) {
    addRoute(
      "route-core",
      "Основной поток",
      "Базовый маршрут по ключевым модулям проекта.",
      nodes.slice(0, 4).map((node) => node.id),
      "violet",
    );
  }

  const base: MapGraph = { districts, nodes, edges, routes };
  return {
    version: 1,
    source: "repo",
    project: {
      name: projectName,
      key,
      repo: `${analysis.source.owner}/${analysis.source.name}`,
      host: analysis.source.host,
    },
    summary: `Карта из ${districts.length} ${districts.length === 1 ? "области" : "областей"}, ${nodes.length} узлов и ${routes.length} маршрутов. Видно, что заденет изменение, ещё до открытия редактора.`,
    ...base,
    insights: analyzeProjectMap(base),
  };
}

/* ---------- Демо-карта: сам NodiFly ---------- */

const demoDistricts: MapDistrict[] = [
  {
    id: "web",
    label: "Интерфейс",
    summary: "Next.js: экраны, доска, граф и вход.",
    kind: "frontend",
    tone: "cyan",
  },
  {
    id: "api",
    label: "Edge Functions",
    summary: "Deno-функции: Git, AI, MCP и вебхуки.",
    kind: "backend",
    tone: "violet",
  },
  {
    id: "db",
    label: "Postgres · Supabase",
    summary: "Доменные схемы, RLS, RPC и граф.",
    kind: "data",
    tone: "emerald",
  },
  {
    id: "ai",
    label: "AI-диспетчеры",
    summary: "Контекст, блокеры, декомпозиция и релиз.",
    kind: "ai",
    tone: "indigo",
  },
  {
    id: "git",
    label: "Git-контур",
    summary: "Провайдеры, вебхуки и Vault.",
    kind: "git",
    tone: "amber",
  },
  {
    id: "infra",
    label: "Надёжность",
    summary: "RLS, guardrails, деплой и проверки.",
    kind: "infra",
    tone: "rose",
  },
];

const demoNodes: MapNode[] = [
  {
    id: "web-entry",
    districtId: "web",
    label: "app/page.tsx",
    path: "apps/web/src/app/page.tsx",
    kind: "entry",
    description: "Лендинг и точка входа в приложение. Ведёт к доске, графу и авторизации.",
    risk: 42,
    health: "watch",
    weight: 4,
    tests: 2,
    tags: ["frontend", "entry"],
  },
  {
    id: "web-board",
    districtId: "web",
    label: "Канбан",
    path: "components/board",
    kind: "module",
    description: "Доска с guardrails: drag & drop, подзадачи и проверка блокеров.",
    risk: 64,
    health: "fragile",
    weight: 5,
    tests: 3,
    tags: ["frontend", "board"],
  },
  {
    id: "web-graph",
    districtId: "web",
    label: "Граф контекста",
    path: "components/graph",
    kind: "module",
    description: "Живое полотно связей: узлы, блокеры, документы и коммиты.",
    risk: 48,
    health: "watch",
    weight: 4,
    tests: 2,
    tags: ["frontend", "graph"],
  },
  {
    id: "web-auth",
    districtId: "web",
    label: "Вход и профиль",
    path: "lib/auth",
    kind: "module",
    description: "Сессия, OAuth, регистрация и поддомен пользователя.",
    risk: 71,
    health: "fragile",
    weight: 3,
    tests: 1,
    tags: ["frontend", "auth"],
  },
  {
    id: "api-mcp",
    districtId: "api",
    label: "mcp",
    path: "functions/mcp",
    kind: "service",
    description: "MCP-сервер для агентов: инструменты чтения графа и создания задач.",
    risk: 58,
    health: "fragile",
    weight: 4,
    tests: 1,
    tags: ["backend", "mcp"],
  },
  {
    id: "api-dispatch",
    districtId: "api",
    label: "ai-dispatch",
    path: "functions/ai-dispatch",
    kind: "service",
    description: "Запуск диспетчера: контекст-подграф → LLM → предложенные действия.",
    risk: 52,
    health: "watch",
    weight: 5,
    tests: 2,
    tags: ["backend", "ai"],
  },
  {
    id: "api-git-import",
    districtId: "api",
    label: "git-import",
    path: "functions/git-import",
    kind: "service",
    description: "Импорт репозитория: снимок, сущности, карта проекта.",
    risk: 66,
    health: "fragile",
    weight: 4,
    tests: 1,
    tags: ["backend", "git"],
  },
  {
    id: "api-webhook",
    districtId: "api",
    label: "git-webhook",
    path: "functions/git-webhook",
    kind: "service",
    description: "Приём вебхуков с проверкой подписи и идемпотентностью.",
    risk: 44,
    health: "watch",
    weight: 3,
    tests: 2,
    tags: ["backend", "git"],
  },
  {
    id: "db-rpc",
    districtId: "db",
    label: "public RPC",
    path: "supabase/migrations",
    kind: "store",
    description: "Единая точка входа в данные: materialize_repo, subdomain_available, finding_to_task.",
    risk: 78,
    health: "broken",
    weight: 5,
    tests: 4,
    tags: ["data", "core"],
  },
  {
    id: "db-identity",
    districtId: "db",
    label: "identity",
    path: "identity.profiles",
    kind: "store",
    description: "Профили, организации и поддомены пользователей.",
    risk: 36,
    health: "watch",
    weight: 3,
    tests: 2,
    tags: ["data", "auth"],
  },
  {
    id: "db-graph",
    districtId: "db",
    label: "graph.nodes",
    path: "graph.nodes · edges",
    kind: "store",
    description: "Граф задач, документов и коммитов. Один узел — один объект контекста.",
    risk: 55,
    health: "fragile",
    weight: 5,
    tests: 3,
    tags: ["data", "graph"],
  },
  {
    id: "db-ai",
    districtId: "db",
    label: "ai.runs",
    path: "ai.runs",
    kind: "store",
    description: "Журнал AI-прогонов, стоимость токенов и предложенные действия.",
    risk: 32,
    health: "watch",
    weight: 3,
    tests: 2,
    tags: ["data", "ai"],
  },
  {
    id: "ai-brain",
    districtId: "ai",
    label: "Диспетчер мозга",
    path: "lib/agents/model.ts",
    kind: "module",
    description: "Модель AI-диспетчеров: роли, действия, одобрения и ограничения.",
    risk: 50,
    health: "watch",
    weight: 4,
    tests: 2,
    tags: ["ai"],
  },
  {
    id: "ai-context",
    districtId: "ai",
    label: "Контекстная капсула",
    path: "components/brain",
    kind: "module",
    description: "Собирает подграф задачи в короткую выжимку для человека или AI.",
    risk: 38,
    health: "watch",
    weight: 3,
    tests: 1,
    tags: ["ai", "context"],
  },
  {
    id: "ai-audit",
    districtId: "ai",
    label: "repo-audit",
    path: "functions/repo-audit",
    kind: "service",
    description: "Эвристическая проверка репозитория: техдолг, тесты, зависимости.",
    risk: 47,
    health: "watch",
    weight: 3,
    tests: 1,
    tags: ["ai", "audit"],
  },
  {
    id: "git-providers",
    districtId: "git",
    label: "providers.ts",
    path: "functions/_shared/providers.ts",
    kind: "module",
    description: "Единый адаптер GitHub, GitLab, Gitea и Bitbucket.",
    risk: 60,
    health: "fragile",
    weight: 4,
    tests: 2,
    tags: ["git"],
  },
  {
    id: "git-vault",
    districtId: "git",
    label: "Vault-секреты",
    path: "vault.decrypted_secrets",
    kind: "store",
    description: "Токены провайдеров и вебхуков. В коде хранятся только ссылки.",
    risk: 69,
    health: "fragile",
    weight: 3,
    tests: 1,
    tags: ["git", "security"],
  },
  {
    id: "git-sync",
    districtId: "git",
    label: "Синхронизация",
    path: "git.links",
    kind: "module",
    description: "Связи коммитов и PR с задачами, автолинковка ключей.",
    risk: 35,
    health: "watch",
    weight: 3,
    tests: 1,
    tags: ["git"],
  },
  {
    id: "infra-rls",
    districtId: "infra",
    label: "RLS и guardrails",
    path: "private.*",
    kind: "infra",
    description: "Политики доступа, tenant-изоляция и запрет закрывать задачу с блокером.",
    risk: 62,
    health: "fragile",
    weight: 4,
    tests: 4,
    tags: ["infra", "security"],
  },
  {
    id: "infra-ci",
    districtId: "infra",
    label: "CI / deploy",
    path: ".github/workflows",
    kind: "infra",
    description: "Сборка веба и деплой Edge Functions.",
    risk: 30,
    health: "healthy",
    weight: 3,
    tests: 2,
    tags: ["infra"],
  },
  {
    id: "infra-tests",
    districtId: "infra",
    label: "Проверки",
    path: "tests / audit",
    kind: "test",
    description: "Сценарные проверки графа, RLS, импорта и карты проекта.",
    risk: 18,
    health: "healthy",
    weight: 2,
    tests: 6,
    tags: ["tests", "shield"],
  },
];

const demoEdges: MapEdge[] = [
  { id: "de1", sourceId: "web-entry", targetId: "web-board", kind: "calls" },
  { id: "de2", sourceId: "web-entry", targetId: "web-graph", kind: "calls" },
  { id: "de3", sourceId: "web-entry", targetId: "web-auth", kind: "calls" },
  { id: "de4", sourceId: "web-board", targetId: "api-dispatch", kind: "calls" },
  { id: "de5", sourceId: "web-graph", targetId: "api-mcp", kind: "calls" },
  { id: "de6", sourceId: "web-auth", targetId: "db-identity", kind: "reads" },
  { id: "de7", sourceId: "web-board", targetId: "db-rpc", kind: "reads" },
  { id: "de8", sourceId: "web-graph", targetId: "db-graph", kind: "reads" },
  { id: "de9", sourceId: "api-dispatch", targetId: "ai-brain", kind: "depends" },
  { id: "de10", sourceId: "ai-brain", targetId: "db-ai", kind: "reads" },
  { id: "de11", sourceId: "ai-brain", targetId: "db-graph", kind: "reads" },
  { id: "de12", sourceId: "ai-context", targetId: "ai-brain", kind: "depends" },
  { id: "de13", sourceId: "ai-context", targetId: "db-graph", kind: "reads" },
  { id: "de14", sourceId: "api-mcp", targetId: "db-rpc", kind: "reads" },
  { id: "de15", sourceId: "api-git-import", targetId: "git-providers", kind: "depends" },
  { id: "de16", sourceId: "api-git-import", targetId: "git-sync", kind: "calls" },
  { id: "de17", sourceId: "api-git-import", targetId: "db-rpc", kind: "reads" },
  { id: "de18", sourceId: "api-webhook", targetId: "git-providers", kind: "depends" },
  { id: "de19", sourceId: "api-webhook", targetId: "db-graph", kind: "reads" },
  { id: "de20", sourceId: "git-providers", targetId: "git-vault", kind: "depends" },
  { id: "de21", sourceId: "git-sync", targetId: "db-graph", kind: "reads" },
  { id: "de22", sourceId: "api-dispatch", targetId: "db-graph", kind: "reads" },
  { id: "de23", sourceId: "api-mcp", targetId: "infra-rls", kind: "depends" },
  { id: "de24", sourceId: "infra-rls", targetId: "db-rpc", kind: "depends" },
  { id: "de25", sourceId: "infra-ci", targetId: "infra-rls", kind: "deploys" },
  { id: "de26", sourceId: "infra-tests", targetId: "web-board", kind: "tests" },
  { id: "de27", sourceId: "infra-tests", targetId: "api-dispatch", kind: "tests" },
  { id: "de28", sourceId: "infra-tests", targetId: "db-rpc", kind: "tests" },
  { id: "de29", sourceId: "infra-tests", targetId: "web-auth", kind: "tests" },
  { id: "de30", sourceId: "ai-audit", targetId: "db-rpc", kind: "reads" },
];

const demoRoutes: MapRoute[] = [
  {
    id: "route-login",
    name: "Первый вход",
    description: "От лендинга до профиля: что трогает каждый шаг пользователя.",
    nodeIds: ["web-entry", "web-auth", "db-identity"],
    tone: "cyan",
  },
  {
    id: "route-ai",
    name: "AI-разбор",
    description: "Доска вызывает диспетчера, тот собирает контекст и пишет в граф.",
    nodeIds: ["web-board", "api-dispatch", "ai-brain", "db-graph", "api-mcp", "db-rpc"],
    tone: "violet",
  },
  {
    id: "route-import",
    name: "Импорт репозитория",
    description: "От адреса репозитория до карты проекта и обновлённого графа.",
    nodeIds: ["web-entry", "api-git-import", "git-providers", "git-vault", "db-graph", "web-graph"],
    tone: "amber",
  },
  {
    id: "route-release",
    name: "Проверка и релиз",
    description: "Тесты, guardrails и деплой: где карта защищает от поломок.",
    nodeIds: ["infra-tests", "web-board", "api-dispatch", "db-rpc", "infra-rls"],
    tone: "emerald",
  },
];

const demoBase: MapGraph = {
  districts: demoDistricts,
  nodes: demoNodes,
  edges: demoEdges,
  routes: demoRoutes,
};

export const demoProjectMap: ProjectMap = {
  version: 1,
  source: "demo",
  project: {
    name: "NodiFly",
    key: "NF",
    repo: "nodifly/nodifly",
    host: "github",
  },
  summary:
    "Демо-карта самого NodiFly: 6 областей, 21 узел и 4 сквозных маршрута. Нажмите «Симулятор удара», чтобы увидеть, что заденет изменение.",
  ...demoBase,
  insights: analyzeProjectMap(demoBase),
};
