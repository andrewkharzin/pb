export type DemoNodeType =
  | "task"
  | "bug"
  | "story"
  | "doc"
  | "commit"
  | "merge_request";

export type DemoStatus =
  | "backlog"
  | "todo"
  | "in_progress"
  | "review"
  | "done";

export type DemoPriority = "low" | "medium" | "high" | "urgent";

export type DemoEdgeRelation =
  | "blocks"
  | "relates_to"
  | "implemented_by"
  | "documented_in"
  | "generated_from"
  | "references";

export type DemoPerson = {
  name: string;
  initials: string;
  color: string;
};

export type DemoNode = {
  parentId?: string;
  id: string;
  key: string;
  number: number;
  type: DemoNodeType;
  title: string;
  summary: string;
  status: DemoStatus;
  priority: DemoPriority;
  assignee: DemoPerson | null;
  tags: string[];
  progress: number;
  comments: number;
  updatedAt: string;
  git?: {
    type: "branch" | "commit" | "merge_request";
    label: string;
  }[];
  aiGenerated?: boolean;
  content?: string;
  position: number;
};

export type DemoEdge = {
  id: string;
  sourceId: string;
  targetId: string;
  relation: DemoEdgeRelation;
};

export type DemoColumn = {
  key: DemoStatus;
  label: string;
  hint: string;
  dotClass: string;
  textClass: string;
  borderClass: string;
  softClass: string;
};

export type DemoAiRun = {
  id: string;
  kind: string;
  label: string;
  model: string;
  status: "running" | "succeeded" | "failed" | "pending";
  taskKey: string;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  time: string;
  progress?: number;
  error?: string;
};

export type DemoIntegration = {
  id: string;
  provider: string;
  repo: string;
  status: "connected" | "paused" | "not_connected";
  branch: string;
  lastSync: string;
  webhooks: number;
  accent: "cyan" | "violet" | "amber";
};

export type DemoDelivery = {
  id: string;
  provider: string;
  event: string;
  detail: string;
  status: "processed" | "ignored" | "failed";
  time: string;
  taskKey?: string;
};

export const demoProject = {
  id: "33333333-3333-4333-8333-333333333333",
  key: "NF",
  name: "NodiFly",
  description:
    "Операционная система контекста: задачи, документы, код и портфолио в одном графе.",
  repo: "nodifly/nodifly",
  branch: "main",
  sprint: "Sprint 12 · Context OS",
  sprintEnds: "через 6 дней",
  progress: 63,
  contextHealth: 86,
  openRisks: 3,
  aiRunsToday: 14,
  members: 5,
};

export const demoPeople: Record<string, DemoPerson> = {
  alex: {
    name: "Алексей",
    initials: "АК",
    color: "from-accent-cyan to-accent-violet",
  },
  mira: {
    name: "Мира",
    initials: "МС",
    color: "from-accent-violet to-accent-magenta",
  },
  oleg: {
    name: "Олег",
    initials: "ОП",
    color: "from-accent-amber to-accent-rose",
  },
};

export const demoColumns: DemoColumn[] = [
  {
    key: "backlog",
    label: "Бэклог",
    hint: "Гипотезы и идеи",
    dotClass: "bg-slate-400",
    textClass: "text-foreground/80",
    borderClass: "border-slate-400/20",
    softClass: "bg-slate-400/10",
  },
  {
    key: "todo",
    label: "К выполнению",
    hint: "Готово к старту",
    dotClass: "bg-cyan-300",
    textClass: "text-accent-cyan",
    borderClass: "border-cyan-400/20",
    softClass: "bg-cyan-400/10",
  },
  {
    key: "in_progress",
    label: "В работе",
    hint: "Фокус спринта",
    dotClass: "bg-amber-300",
    textClass: "text-accent-amber",
    borderClass: "border-amber-400/20",
    softClass: "bg-amber-400/10",
  },
  {
    key: "review",
    label: "Ревью",
    hint: "Проверка контекста",
    dotClass: "bg-violet-300",
    textClass: "text-accent-violet",
    borderClass: "border-violet-400/20",
    softClass: "bg-violet-400/10",
  },
  {
    key: "done",
    label: "Готово",
    hint: "Доказано и связано",
    dotClass: "bg-emerald-300",
    textClass: "text-accent-emerald",
    borderClass: "border-emerald-400/20",
    softClass: "bg-emerald-400/10",
  },
];

export const demoNodes: DemoNode[] = [
  {
    id: "n18",
    key: "NF-18",
    number: 18,
    type: "task",
    title: "Единый граф задач и документов",
    summary:
      "nodes и edges заменили отдельные таблицы задач, документов и коммитов. Один узел — один объект контекста.",
    status: "done",
    priority: "high",
    assignee: demoPeople.alex,
    tags: ["core", "graph"],
    progress: 100,
    comments: 4,
    updatedAt: "2 дня назад",
    git: [{ type: "commit", label: "a4f19c2" }],
    content:
      "Единый граф позволяет AI видеть не только задачу, но и её документы, коммиты и зависимости.",
    position: 0,
  },
  {
    id: "n21",
    key: "NF-21",
    number: 21,
    type: "doc",
    title: "ADR-001: почему граф, а не набор таблиц",
    summary:
      "Решение зафиксировано как узел графа. AI и люди читают один и тот же источник истины.",
    status: "done",
    priority: "high",
    assignee: demoPeople.mira,
    tags: ["architecture", "decision"],
    progress: 100,
    comments: 2,
    updatedAt: "1 день назад",
    content:
      "Карточка трекера теряет контекст. Узел графа хранит связи с кодом, документами, блокерами и портфолио.",
    position: 1,
  },
  {
    id: "n12",
    key: "NF-12",
    number: 12,
    type: "commit",
    title: "feat: RLS-хелперы в private schema",
    summary:
      "Хелперы has_project_access и can_write_project вынесены из public, чтобы не было рекурсии политик.",
    status: "done",
    priority: "medium",
    assignee: demoPeople.alex,
    tags: ["security", "rls"],
    progress: 100,
    comments: 1,
    updatedAt: "3 дня назад",
    git: [{ type: "commit", label: "c91b8e0" }],
    content:
      "security definer + фиксированный search_path. Клиент не может вызвать хелпер напрямую без грантов.",
    position: 2,
  },
  {
    id: "n24",
    key: "NF-24",
    number: 24,
    type: "task",
    title: "AI-диспетчер: проверка блокеров",
    summary:
      "Перед завершением задачи AI проверяет открытые blocks-связи и не даёт нарушить инвариант.",
    status: "in_progress",
    priority: "urgent",
    assignee: demoPeople.alex,
    tags: ["ai", "guardrails"],
    progress: 68,
    comments: 7,
    updatedAt: "12 минут назад",
    git: [{ type: "branch", label: "feature/NF-24-dispatcher" }],
    content:
      "Guardrail работает на уровне БД и AI-диспетчера. Нельзя перевести задачу в done, пока есть открытый блокер.",
    position: 0,
  },
  {
    id: "n27",
    key: "NF-27",
    number: 27,
    type: "task",
    title: "Gitea webhook → git_links",
    summary:
      "Коммиты и MR автоматически привязываются к задачам по ключу NF-123. Повторные доставки идемпотентны.",
    status: "in_progress",
    priority: "high",
    assignee: demoPeople.mira,
    tags: ["git", "gitea"],
    progress: 45,
    comments: 5,
    updatedAt: "18 минут назад",
    git: [
      { type: "branch", label: "feature/NF-27-gitea" },
      { type: "merge_request", label: "MR !14" },
    ],
    content:
      "Webhook пишет delivery в git_webhook_deliveries, извлекает ключ задачи и создаёт git_links.",
    position: 1,
  },
  {
    id: "n35",
    key: "NF-35",
    number: 35,
    type: "task",
    title: "Контекстная капсула для LLM",
    summary:
      "Один клик собирает компактный подграф: задачу, блокеры, документы, коммиты и последние решения.",
    status: "review",
    priority: "high",
    assignee: demoPeople.alex,
    tags: ["ai", "context"],
    progress: 85,
    comments: 3,
    updatedAt: "34 минуты назад",
    aiGenerated: true,
    content:
      "Капсула снижает шум в промпте и делает ответы AI проверяемыми: каждое утверждение ссылается на узел.",
    position: 0,
  },
  {
    id: "n31",
    key: "NF-31",
    number: 31,
    type: "task",
    title: "Portfolio Forge: сборка из артефактов",
    summary:
      "Портфолио собирается из завершённых задач, коммитов и документов, а не из выдуманных описаний.",
    status: "todo",
    priority: "high",
    assignee: demoPeople.mira,
    tags: ["portfolio", "ai"],
    progress: 0,
    comments: 2,
    updatedAt: "1 час назад",
    content:
      "Каждый блок страницы ссылается на доказательство в графе. Публикация открывает anon-доступ только к published-странице.",
    position: 0,
  },
  {
    id: "n33",
    key: "NF-33",
    number: 33,
    type: "task",
    title: "Realtime Broadcast для канбана",
    summary:
      "Изменения графа уходят в канал project:<id> через realtime.broadcast_changes, без публикации таблиц.",
    status: "backlog",
    priority: "medium",
    assignee: null,
    tags: ["realtime", "infra"],
    progress: 0,
    comments: 0,
    updatedAt: "2 часа назад",
    content:
      "Broadcast лучше масштабируется, а политики realtime.messages проверяют доступ к проекту.",
    position: 0,
  },
  {
    id: "n40",
    key: "NF-40",
    number: 40,
    type: "task",
    title: "Онбординг: demo workspace",
    summary:
      "Новая команда за 60 секунд видит готовый граф, AI-прогоны и портфолио на демо-данных.",
    status: "todo",
    priority: "low",
    assignee: demoPeople.alex,
    tags: ["growth", "dx"],
    progress: 10,
    comments: 1,
    updatedAt: "3 часа назад",
    content:
      "Demo workspace должен объяснять ценность графа через действие, а не через лендинг.",
    position: 1,
  },
  {
    id: "n42",
    key: "NF-42",
    number: 42,
    type: "bug",
    title: "Гонка при смене колонки",
    summary:
      "Два клиента одновременно меняют column_id — нужен optimistic lock по updated_at.",
    status: "in_progress",
    priority: "high",
    assignee: demoPeople.oleg,
    tags: ["realtime", "bug"],
    progress: 30,
    comments: 6,
    updatedAt: "26 минут назад",
    git: [{ type: "branch", label: "fix/NF-42-column-race" }],
    content:
      "Проверить версию узла перед update. При конфликте вернуть 409 и актуальное состояние.",
    position: 2,
  },
  {
    id: "n43",
    key: "NF-43",
    number: 43,
    type: "story",
    title: "Портфолио: шаблон Terminal",
    summary:
      "Строгий монохромный шаблон для инженеров с evidence-first блоками и ссылками на коммиты.",
    status: "backlog",
    priority: "low",
    assignee: null,
    tags: ["portfolio", "design"],
    progress: 0,
    comments: 0,
    updatedAt: "4 часа назад",
    content:
      "Шаблон не должен превращаться в отдельный редактор: только токены темы и порядок блоков.",
    position: 1,
  },
];

export const demoEdges: DemoEdge[] = [
  { id: "e1", sourceId: "n24", targetId: "n27", relation: "blocks" },
  { id: "e2", sourceId: "n27", targetId: "n31", relation: "blocks" },
  { id: "e3", sourceId: "n21", targetId: "n24", relation: "documented_in" },
  { id: "e4", sourceId: "n21", targetId: "n27", relation: "documented_in" },
  { id: "e5", sourceId: "n18", targetId: "n12", relation: "implemented_by" },
  { id: "e6", sourceId: "n24", targetId: "n35", relation: "relates_to" },
  { id: "e7", sourceId: "n35", targetId: "n21", relation: "generated_from" },
  { id: "e8", sourceId: "n31", targetId: "n35", relation: "references" },
  { id: "e9", sourceId: "n18", targetId: "n21", relation: "relates_to" },
  { id: "e10", sourceId: "n42", targetId: "n33", relation: "relates_to" },
];

export const demoAiRuns: DemoAiRun[] = [
  {
    id: "run-1",
    kind: "suggest_blockers",
    label: "Поиск скрытых блокеров",
    model: "gpt-4.1-mini",
    status: "succeeded",
    taskKey: "NF-24",
    tokensIn: 1840,
    tokensOut: 420,
    costUsd: 0.01,
    time: "5 минут назад",
  },
  {
    id: "run-2",
    kind: "generate_changelog",
    label: "Черновик changelog",
    model: "gpt-4.1",
    status: "succeeded",
    taskKey: "NF-27",
    tokensIn: 8420,
    tokensOut: 2110,
    costUsd: 0.07,
    time: "12 минут назад",
  },
  {
    id: "run-3",
    kind: "generate_portfolio",
    label: "Portfolio Forge",
    model: "claude-sonnet",
    status: "running",
    taskKey: "NF-31",
    tokensIn: 12600,
    tokensOut: 3800,
    costUsd: 0.12,
    time: "сейчас",
    progress: 62,
  },
  {
    id: "run-4",
    kind: "review_mr",
    label: "Ревью merge request",
    model: "gpt-4.1",
    status: "failed",
    taskKey: "NF-27",
    tokensIn: 0,
    tokensOut: 0,
    costUsd: 0,
    time: "3 часа назад",
    error: "Gitea API: timeout после 30s",
  },
  {
    id: "run-5",
    kind: "embed_nodes",
    label: "Индексация графа",
    model: "text-embedding-3-large",
    status: "succeeded",
    taskKey: "128 узлов",
    tokensIn: 24800,
    tokensOut: 0,
    costUsd: 0.02,
    time: "сегодня, 09:14",
  },
];

export const demoIntegrations: DemoIntegration[] = [
  {
    id: "gitea",
    provider: "Gitea",
    repo: "nodifly/nodifly",
    status: "connected",
    branch: "main",
    lastSync: "2 минуты назад",
    webhooks: 148,
    accent: "cyan",
  },
  {
    id: "github",
    provider: "GitHub",
    repo: "nodifly/portfolio",
    status: "paused",
    branch: "main",
    lastSync: "вчера, 18:40",
    webhooks: 32,
    accent: "violet",
  },
  {
    id: "gitlab",
    provider: "GitLab",
    repo: "nodifly/infra",
    status: "not_connected",
    branch: "main",
    lastSync: "—",
    webhooks: 0,
    accent: "amber",
  },
];

export const demoDeliveries: DemoDelivery[] = [
  {
    id: "d1",
    provider: "Gitea",
    event: "push",
    detail: "feat(dispatcher): guard blockers · NF-24",
    status: "processed",
    time: "2 мин назад",
    taskKey: "NF-24",
  },
  {
    id: "d2",
    provider: "Gitea",
    event: "pull_request.opened",
    detail: "feature/NF-35-context-capsule",
    status: "processed",
    time: "18 мин назад",
    taskKey: "NF-35",
  },
  {
    id: "d3",
    provider: "Gitea",
    event: "push",
    detail: "chore: update lockfile",
    status: "ignored",
    time: "42 мин назад",
  },
  {
    id: "d4",
    provider: "GitHub",
    event: "push",
    detail: "fix(portfolio): evidence block NF-31",
    status: "processed",
    time: "1 ч назад",
    taskKey: "NF-31",
  },
  {
    id: "d5",
    provider: "Gitea",
    event: "pull_request.synchronized",
    detail: "review_mr timeout после 30s",
    status: "failed",
    time: "3 ч назад",
    taskKey: "NF-27",
  },
];

export const demoActivity = [
  {
    id: "a1",
    actor: "AI-диспетчер",
    action: "связал коммит с задачей",
    target: "NF-24",
    time: "2 мин назад",
    tone: "cyan" as const,
  },
  {
    id: "a2",
    actor: "Мира",
    action: "перевела в ревью",
    target: "NF-35",
    time: "34 мин назад",
    tone: "violet" as const,
  },
  {
    id: "a3",
    actor: "Guardrail",
    action: "заблокировал завершение",
    target: "NF-31",
    time: "1 ч назад",
    tone: "rose" as const,
  },
  {
    id: "a4",
    actor: "Алексей",
    action: "собрал контекстную капсулу",
    target: "NF-24",
    time: "2 ч назад",
    tone: "amber" as const,
  },
  {
    id: "a5",
    actor: "Portfolio Forge",
    action: "сгенерировал черновик из 8 узлов",
    target: "portfolio",
    time: "3 ч назад",
    tone: "emerald" as const,
  },
];

export const demoPortfolio = {
  slug: "alexey/nodifly",
  title: "NodiFly — операционная система контекста",
  tagline:
    "Канбан, который знает не только статус задачи, но и весь её контекст: документы, коммиты, блокеры и решения.",
  stack: ["Next.js 15", "Supabase", "PostgreSQL", "pgvector", "Gitea", "pgflow"],
  metrics: [
    { label: "задач в графе", value: "128" },
    { label: "связанных коммитов", value: "64" },
    { label: "AI-прогонов", value: "312" },
    { label: "контекст", value: "86%" },
  ],
  caseStudy: [
    {
      title: "Проблема",
      body: "Трекер знает статус, но теряет причину. AI получает карточку без документов, коммитов и истории решений — и отвечает в вакууме.",
    },
    {
      title: "Решение",
      body: "Единый граф узлов и связей. Каждая задача связана с документами, кодом, блокерами и артефактами. AI работает с проверяемым подграфом.",
    },
    {
      title: "Результат",
      body: "Контекстная капсула сокращает промпт, guardrails не дают завершить заблокированную задачу, а портфолио собирается из реальных доказательств.",
    },
  ],
  evidence: [
    { key: "NF-18", label: "Единый граф задач и документов", kind: "task" },
    { key: "NF-24", label: "AI-диспетчер и guardrails", kind: "task" },
    { key: "NF-27", label: "Gitea webhook → git_links", kind: "task" },
    { key: "NF-35", label: "Контекстная капсула", kind: "task" },
    { key: "a4f19c2", label: "feat: graph core", kind: "commit" },
    { key: "ADR-001", label: "Почему граф, а не таблицы", kind: "doc" },
  ],
  readiness: 82,
  url: "nodifly.dev/u/alexey",
};

export function getNodeById(id: string) {
  return demoNodes.find((node) => node.id === id);
}

export function getNodeByKey(key: string) {
  return demoNodes.find((node) => node.key === key);
}

export function getNodeLabel(id: string) {
  return getNodeById(id)?.key ?? id;
}

export function getOpenBlockers(
  nodeId: string,
  nodes: DemoNode[] = demoNodes,
  edges: DemoEdge[] = demoEdges,
) {
  const blockers = edges
    .filter((edge) => edge.relation === "blocks" && edge.targetId === nodeId)
    .map((edge) => edge.sourceId);

  return nodes.filter(
    (node) => blockers.includes(node.id) && node.status !== "done",
  );
}

export function getBlockingTargets(
  nodeId: string,
  nodes: DemoNode[] = demoNodes,
  edges: DemoEdge[] = demoEdges,
) {
  const targets = edges
    .filter((edge) => edge.relation === "blocks" && edge.sourceId === nodeId)
    .map((edge) => edge.targetId);

  return nodes.filter((node) => targets.includes(node.id));
}

export function getRelatedEdges(nodeId: string, edges: DemoEdge[] = demoEdges) {
  return edges.filter(
    (edge) => edge.sourceId === nodeId || edge.targetId === nodeId,
  );
}

export function getNodeNeighbors(nodeId: string, edges: DemoEdge[] = demoEdges) {
  const ids = new Set<string>();

  for (const edge of getRelatedEdges(nodeId, edges)) {
    ids.add(edge.sourceId === nodeId ? edge.targetId : edge.sourceId);
  }

  return ids;
}

export const statusLabels: Record<DemoStatus, string> = {
  backlog: "Бэклог",
  todo: "К выполнению",
  in_progress: "В работе",
  review: "Ревью",
  done: "Готово",
};

export const typeLabels: Record<DemoNodeType, string> = {
  task: "Задача",
  bug: "Баг",
  story: "Story",
  doc: "Документ",
  commit: "Коммит",
  merge_request: "Merge request",
};

export const relationLabels: Record<DemoEdgeRelation, string> = {
  blocks: "Блокирует",
  relates_to: "Связано",
  implemented_by: "Реализовано",
  documented_in: "Описано",
  generated_from: "Сгенерировано",
  references: "Ссылается",
};

export const relationColors: Record<DemoEdgeRelation, string> = {
  blocks: "#fb7185",
  relates_to: "#64748b",
  implemented_by: "#22d3ee",
  documented_in: "#a78bfa",
  generated_from: "#34d399",
  references: "#fbbf24",
};

export const graphPositions: Record<string, { x: number; y: number }> = {
  n21: { x: 250, y: 100 },
  n43: { x: 850, y: 95 },
  n12: { x: 660, y: 135 },
  n24: { x: 430, y: 235 },
  n27: { x: 645, y: 310 },
  n31: { x: 885, y: 305 },
  n18: { x: 170, y: 335 },
  n35: { x: 435, y: 485 },
  n40: { x: 160, y: 545 },
  n33: { x: 660, y: 535 },
  n42: { x: 905, y: 510 },
};

export const priorityMeta: Record<
  DemoPriority,
  { label: string; className: string }
> = {
  low: { label: "Низкий", className: "text-muted-foreground" },
  medium: { label: "Средний", className: "text-accent-cyan" },
  high: { label: "Высокий", className: "text-accent-amber" },
  urgent: { label: "Срочно", className: "text-accent-rose" },
};
