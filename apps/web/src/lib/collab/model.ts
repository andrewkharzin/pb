import {
  demoEdges,
  demoNodes,
  demoPeople,
  demoProject,
  relationLabels,
  statusLabels,
  type DemoNode,
} from "@/lib/demo/data";
import type { GeneratedPlan } from "@/lib/onboarding/plan";
import {
  demoProjectMap,
  edgeKindLabels,
  type MapTone,
  type ProjectMap,
} from "@/lib/project/map";

/* ============================================================
   Пульс проекта — коммуникационная ткань NodiFly.

   Не отдельный чат, а контекстные нити вокруг любой сущности:
   задачи, узла карты, файла, коммита, инсайта или проекта.
   Уникальные механики:
   • решение резонирует на связанные сущности по графу;
   • круг — синхронное голосование с детерминированным AI-протоколом;
   • эстафета — передача контекста с подтверждением;
   • живой фокус и присутствие участников;
   • проектные роли и специальные права;
   • приглашения по ссылке с ролью и правами.
   ============================================================ */

export const PULSE_ROLES = [
  "owner",
  "admin",
  "architect",
  "builder",
  "reviewer",
  "observer",
] as const;

export type PulseRole = (typeof PULSE_ROLES)[number];

export const PULSE_PERMISSIONS = [
  "invite",
  "manage_roles",
  "resolve_decisions",
  "call_huddle",
  "handoff",
  "moderate",
] as const;

export type PulsePermission = (typeof PULSE_PERMISSIONS)[number];

export const roleMeta: Record<
  PulseRole,
  { label: string; hint: string; tone: MapTone; permissions: PulsePermission[] }
> = {
  owner: {
    label: "Владелец",
    hint: "Создатель проекта. Все права, включая управление людьми.",
    tone: "amber",
    permissions: [...PULSE_PERMISSIONS],
  },
  admin: {
    label: "Администратор",
    hint: "Управляет людьми, правами, решениями и кругами.",
    tone: "violet",
    permissions: [...PULSE_PERMISSIONS],
  },
  architect: {
    label: "Архитектор",
    hint: "Фиксирует решения, созывает круги и передаёт контекст.",
    tone: "cyan",
    permissions: ["resolve_decisions", "call_huddle", "handoff"],
  },
  builder: {
    label: "Разработчик",
    hint: "Пишет в нити, голосует и передаёт эстафету.",
    tone: "emerald",
    permissions: ["handoff"],
  },
  reviewer: {
    label: "Ревьюер",
    hint: "Комментирует и голосует, но не фиксирует решения.",
    tone: "indigo",
    permissions: [],
  },
  observer: {
    label: "Наблюдатель",
    hint: "Только читает пульс проекта.",
    tone: "slate",
    permissions: [],
  },
};

export const permissionMeta: Record<
  PulsePermission,
  { label: string; hint: string; tone: MapTone }
> = {
  invite: {
    label: "Приглашать",
    hint: "Создавать ссылки-приглашения и принимать людей в проект.",
    tone: "cyan",
  },
  manage_roles: {
    label: "Менять роли",
    hint: "Назначать роли и специальные права участников.",
    tone: "violet",
  },
  resolve_decisions: {
    label: "Фиксировать решения",
    hint: "Превращать обсуждение в решение, которое резонирует на карту.",
    tone: "amber",
  },
  call_huddle: {
    label: "Созывать круги",
    hint: "Запускать голосование и закрывать круг AI-протоколом.",
    tone: "emerald",
  },
  handoff: {
    label: "Передавать эстафету",
    hint: "Передавать контекст коллеге с подтверждением.",
    tone: "indigo",
  },
  moderate: {
    label: "Модерировать",
    hint: "Редактировать и удалять чужие сообщения.",
    tone: "rose",
  },
};

export const presenceMeta: Record<
  PulsePresenceStatus,
  { label: string; tone: MapTone }
> = {
  online: { label: "онлайн", tone: "emerald" },
  focus: { label: "в фокусе", tone: "cyan" },
  away: { label: "отошёл", tone: "slate" },
  dnd: { label: "не беспокоить", tone: "rose" },
};

export type PulsePresenceStatus = "online" | "focus" | "away" | "dnd";

export const PULSE_ENTITY_TYPES = [
  "project",
  "task",
  "map",
  "insight",
  "route",
  "file",
  "commit",
  "doc",
] as const;

export type PulseEntityType = (typeof PULSE_ENTITY_TYPES)[number];

export const entityTypeMeta: Record<
  PulseEntityType,
  { label: string; plural: string; tone: MapTone }
> = {
  project: { label: "Проект", plural: "Проект", tone: "amber" },
  task: { label: "Задача", plural: "Задачи", tone: "cyan" },
  map: { label: "Узел карты", plural: "Карта проекта", tone: "violet" },
  insight: { label: "Инсайт", plural: "Инсайты", tone: "rose" },
  route: { label: "Маршрут", plural: "Маршруты", tone: "emerald" },
  file: { label: "Файл", plural: "Файлы", tone: "slate" },
  commit: { label: "Коммит", plural: "Коммиты", tone: "indigo" },
  doc: { label: "Документ", plural: "Документы", tone: "slate" },
};

export type PulseEntity = {
  key: string;
  type: PulseEntityType;
  id: string;
  label: string;
  path?: string;
  meta?: string;
  tone?: MapTone;
  tags?: string[];
};

export type PulseRelation = { key: string; reason: string };

export type PulseContext = {
  projectName: string;
  projectKey: string;
  repo: string;
  entities: PulseEntity[];
  byKey: Record<string, PulseEntity>;
  relations: Record<string, PulseRelation[]>;
};

export type PulseMember = {
  id: string;
  name: string;
  initials: string;
  color: string;
  username?: string;
  title: string;
  role: PulseRole;
  permissions: PulsePermission[];
  status: PulsePresenceStatus;
  focusKey: string | null;
  lastSeenMin: number;
};

export type PulseThreadKind = "discussion" | "question" | "decision" | "signal";

export type PulseThread = {
  id: string;
  anchor: PulseEntity;
  title: string;
  kind: PulseThreadKind;
  status: "open" | "resolved";
  createdBy: string;
  createdAt: string;
  lastMessageAt?: string;
};

export type PulseMessageKind =
  | "message"
  | "question"
  | "decision"
  | "signal"
  | "handoff"
  | "system";

export type PulseMessage = {
  id: string;
  threadId: string;
  authorId: string | null;
  kind: PulseMessageKind;
  body: string;
  createdAt: string;
  replyTo?: string;
  decisionId?: string;
  reactions: Record<string, string[]>;
  meta?: Record<string, string>;
};

export type PulseDecisionStatus = "proposed" | "active" | "superseded" | "rejected";

export type PulseDecision = {
  id: string;
  threadId: string;
  messageId: string;
  anchor: PulseEntity;
  title: string;
  status: PulseDecisionStatus;
  resolvedBy: string;
  resolvedAt: string;
};

export type PulseVote = "yes" | "no" | "abstain";

export type PulseHuddle = {
  id: string;
  threadId: string | null;
  anchor: PulseEntity;
  title: string;
  agenda: string;
  status: "open" | "closed" | "cancelled";
  createdBy: string;
  createdAt: string;
  closesAt: string;
  closedAt?: string;
  votes: Record<string, PulseVote>;
  outcomeDecisionId?: string;
};

export type PulseHandoffStatus = "pending" | "accepted" | "declined" | "done";

export type PulseHandoff = {
  id: string;
  threadId: string | null;
  anchor: PulseEntity;
  fromId: string;
  toId: string;
  note: string;
  status: PulseHandoffStatus;
  createdAt: string;
  acceptedAt?: string;
};

export type PulseInviteStatus = "pending" | "accepted" | "revoked";

export type PulseInvite = {
  id: string;
  email: string;
  name?: string;
  role: PulseRole;
  permissions: PulsePermission[];
  token: string;
  status: PulseInviteStatus;
  createdBy: string;
  createdAt: string;
};

export type PulseState = {
  version: 1;
  projectKey: string;
  currentUserId: string;
  members: PulseMember[];
  threads: PulseThread[];
  messages: PulseMessage[];
  decisions: PulseDecision[];
  huddles: PulseHuddle[];
  handoffs: PulseHandoff[];
  invites: PulseInvite[];
};

export type DecisionEcho = { entity: PulseEntity; reason: string };
export type EntityDecision = {
  decision: PulseDecision;
  relation: "direct" | "resonant";
  reason?: string;
};

export const threadKindMeta: Record<
  PulseThreadKind,
  { label: string; tone: MapTone }
> = {
  discussion: { label: "Обсуждение", tone: "cyan" },
  question: { label: "Вопрос", tone: "amber" },
  decision: { label: "Решение", tone: "violet" },
  signal: { label: "Сигнал", tone: "rose" },
};

export const messageKindMeta: Record<
  PulseMessageKind,
  { label: string; tone: MapTone; hint: string }
> = {
  message: {
    label: "Сообщение",
    tone: "slate",
    hint: "Обычная реплика в нити",
  },
  question: {
    label: "Вопрос",
    tone: "amber",
    hint: "Нужен ответ или решение",
  },
  decision: {
    label: "Решение",
    tone: "violet",
    hint: "Резонирует на связанные сущности карты",
  },
  signal: {
    label: "Сигнал",
    tone: "rose",
    hint: "Риск, аномалия или важное наблюдение",
  },
  handoff: {
    label: "Эстафета",
    tone: "cyan",
    hint: "Передача контекста коллеге",
  },
  system: {
    label: "Система",
    tone: "slate",
    hint: "Служебное событие нити",
  },
};

export const decisionStatusMeta: Record<
  PulseDecisionStatus,
  { label: string; tone: MapTone }
> = {
  proposed: { label: "предложение", tone: "amber" },
  active: { label: "действует", tone: "emerald" },
  superseded: { label: "заменено", tone: "slate" },
  rejected: { label: "отклонено", tone: "rose" },
};

export const voteMeta: Record<PulseVote, { label: string; tone: MapTone }> = {
  yes: { label: "За", tone: "emerald" },
  no: { label: "Против", tone: "rose" },
  abstain: { label: "Воздержался", tone: "slate" },
};

export function entityKey(type: PulseEntityType, id: string) {
  return `${type}:${id}`;
}

export function entityTypeLabel(type: PulseEntityType) {
  return entityTypeMeta[type].label;
}

export function permissionsForRole(role: PulseRole): PulsePermission[] {
  return [...roleMeta[role].permissions];
}

export function canWrite(member: PulseMember | null | undefined) {
  return Boolean(member && member.role !== "observer");
}

export function can(
  member: PulseMember | null | undefined,
  permission: PulsePermission,
) {
  if (!member) return false;
  if (member.role === "owner" || member.role === "admin") return true;
  return member.permissions.includes(permission);
}

export function initialsFrom(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (parts.length === 0) return "??";
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

const memberColors = [
  "from-accent-cyan to-accent-violet",
  "from-accent-violet to-accent-magenta",
  "from-accent-amber to-accent-rose",
  "from-accent-emerald to-accent-cyan",
  "from-accent-indigo to-accent-violet",
  "from-accent-rose to-accent-amber",
];

export function colorFor(seed: string) {
  let hash = 0;
  for (const char of seed) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return memberColors[hash % memberColors.length];
}

export function shortTime(iso: string) {
  return iso.slice(11, 16);
}

export function formatCountdown(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

export function truncateText(text: string, max: number) {
  const normalized = text.replace(/\s+/g, " ").trim();
  return normalized.length > max ? `${normalized.slice(0, max - 1)}…` : normalized;
}

/* ---------- Контекст: каталог сущностей и связи для резонанса ---------- */

const healthTone: Record<string, MapTone> = {
  healthy: "emerald",
  watch: "cyan",
  fragile: "amber",
  broken: "rose",
};

const taskTone: Record<string, MapTone> = {
  done: "emerald",
  review: "violet",
  in_progress: "amber",
  todo: "cyan",
  backlog: "slate",
};

function demoNodeType(node: DemoNode): PulseEntityType {
  if (node.type === "doc") return "doc";
  if (node.type === "commit" || node.type === "merge_request") return "commit";
  return "task";
}

export function buildPulseContext(plan: GeneratedPlan | null): PulseContext {
  const map: ProjectMap = plan?.inspection?.map ?? demoProjectMap;
  const tasks: DemoNode[] = plan?.tasks?.length ? plan.tasks : demoNodes;
  const edges = plan?.edges?.length ? plan.edges : demoEdges;
  const projectName = plan?.project.name ?? demoProject.name;
  const projectKey = plan?.project.key ?? demoProject.key;
  const repo = map.project.repo || demoProject.repo;

  const entities: PulseEntity[] = [];
  const byKey: Record<string, PulseEntity> = {};
  const relations: Record<string, PulseRelation[]> = {};

  function addEntity(entity: PulseEntity) {
    if (byKey[entity.key]) return;
    entities.push(entity);
    byKey[entity.key] = entity;
    relations[entity.key] = [];
  }

  function addRelation(fromKey: string, toKey: string, reason: string) {
    if (fromKey === toKey) return;
    if (!byKey[fromKey] || !byKey[toKey]) return;
    const list = relations[fromKey] ?? [];
    if (list.some((item) => item.key === toKey)) return;
    if (list.length >= 18) return;
    list.push({ key: toKey, reason });
    relations[fromKey] = list;
  }

  addEntity({
    key: "project:main",
    type: "project",
    id: "main",
    label: projectName,
    path: repo,
    meta: `${projectKey} · ${map.districts.length} областей · ${map.nodes.length} узлов`,
    tone: "amber",
    tags: ["project"],
  });

  const taskKeyById = new Map<string, string>();
  for (const node of tasks) {
    const type = demoNodeType(node);
    const key = entityKey(type, node.id);
    taskKeyById.set(node.id, key);
    addEntity({
      key,
      type,
      id: node.id,
      label: `${node.key} · ${node.title}`,
      path: node.git?.[0]?.label ?? node.key,
      meta: statusLabels[node.status],
      tone: taskTone[node.status] ?? "cyan",
      tags: node.tags,
    });
  }

  const districtLabels = new Map(
    map.districts.map((district) => [district.id, district.label]),
  );
  const mapKeyById = new Map<string, string>();
  const mapNodeByPath = new Map<string, string[]>();
  for (const node of map.nodes) {
    const key = entityKey("map", node.id);
    mapKeyById.set(node.id, key);
    addEntity({
      key,
      type: "map",
      id: node.id,
      label: node.label,
      path: node.path,
      meta: `${districtLabels.get(node.districtId) ?? node.districtId} · риск ${node.risk}`,
      tone: healthTone[node.health] ?? "cyan",
      tags: node.tags,
    });
    if (node.path) {
      const list = mapNodeByPath.get(node.path) ?? [];
      list.push(key);
      mapNodeByPath.set(node.path, list);
    }
  }

  for (const insight of map.insights) {
    const key = entityKey("insight", insight.id);
    addEntity({
      key,
      type: "insight",
      id: insight.id,
      label: insight.title,
      meta: insight.kind,
      tone: insight.tone,
      tags: [insight.kind],
    });
    if (insight.nodeId) {
      const nodeKey = mapKeyById.get(insight.nodeId);
      if (nodeKey) {
        addRelation(key, nodeKey, "указывает на узел");
        addRelation(nodeKey, key, "есть инсайт");
      }
    }
  }

  for (const route of map.routes) {
    const key = entityKey("route", route.id);
    addEntity({
      key,
      type: "route",
      id: route.id,
      label: route.name,
      meta: route.description,
      tone: route.tone,
      tags: ["route"],
    });
    for (const nodeId of route.nodeIds) {
      const nodeKey = mapKeyById.get(nodeId);
      if (nodeKey) {
        addRelation(key, nodeKey, "проходит через");
        addRelation(nodeKey, key, "входит в маршрут");
      }
    }
  }

  for (const [path, nodeKeys] of mapNodeByPath) {
    const key = entityKey("file", path);
    addEntity({
      key,
      type: "file",
      id: path,
      label: path,
      path,
      meta: "файл из карты проекта",
      tone: "slate",
      tags: ["file"],
    });
    for (const nodeKey of nodeKeys) {
      addRelation(key, nodeKey, "описывает модуль");
      addRelation(nodeKey, key, "файл в карте");
    }
  }

  for (const node of tasks) {
    const taskKey = taskKeyById.get(node.id);
    if (!taskKey) continue;
    for (const git of node.git ?? []) {
      if (git.type === "branch") continue;
      const key = entityKey("commit", git.label);
      addEntity({
        key,
        type: "commit",
        id: git.label,
        label: git.label,
        path: "git",
        meta: git.type === "merge_request" ? "merge request" : "коммит",
        tone: "indigo",
        tags: ["git"],
      });
      addRelation(key, taskKey, "подтверждает задачу");
      addRelation(taskKey, key, "подтверждён коммитом");
    }
  }

  for (const edge of edges) {
    const sourceKey = taskKeyById.get(edge.sourceId);
    const targetKey = taskKeyById.get(edge.targetId);
    if (!sourceKey || !targetKey) continue;
    const reason = relationLabels[edge.relation] ?? "связь в графе";
    addRelation(sourceKey, targetKey, reason);
    addRelation(targetKey, sourceKey, reason);
  }

  for (const edge of map.edges) {
    const sourceKey = mapKeyById.get(edge.sourceId);
    const targetKey = mapKeyById.get(edge.targetId);
    if (!sourceKey || !targetKey) continue;
    const reason = edgeKindLabels[edge.kind];
    addRelation(sourceKey, targetKey, reason);
    addRelation(targetKey, sourceKey, reason);
  }

  // Общие темы между задачами и узлами карты — ещё один канал резонанса.
  const taskEntities = entities.filter(
    (entity) => entity.type === "task" || entity.type === "doc" || entity.type === "commit",
  );
  const mapEntities = entities.filter((entity) => entity.type === "map");
  for (const taskEntity of taskEntities) {
    const taskTags = taskEntity.tags ?? [];
    if (taskTags.length === 0) continue;
    let matched = 0;
    for (const mapEntity of mapEntities) {
      if (matched >= 3) break;
      const common = taskTags.filter((tag) => (mapEntity.tags ?? []).includes(tag));
      if (common.length === 0) continue;
      const reason = `общая тема: ${common.slice(0, 2).join(", ")}`;
      addRelation(taskEntity.key, mapEntity.key, reason);
      addRelation(mapEntity.key, taskEntity.key, reason);
      matched++;
    }
  }

  return {
    projectName,
    projectKey,
    repo,
    entities,
    byKey,
    relations,
  };
}

export function searchEntities(context: PulseContext, query: string) {
  const normalized = query.trim().toLowerCase();
  const order = new Map(PULSE_ENTITY_TYPES.map((type, index) => [type, index]));
  const list = normalized
    ? context.entities.filter((entity) =>
        `${entity.label} ${entity.path ?? ""} ${entity.meta ?? ""} ${(entity.tags ?? []).join(" ")}`
          .toLowerCase()
          .includes(normalized),
      )
    : context.entities;
  return [...list].sort((a, b) => {
    const byType = (order.get(a.type) ?? 99) - (order.get(b.type) ?? 99);
    if (byType !== 0) return byType;
    return a.label.localeCompare(b.label, "ru");
  });
}

export function groupEntities(entities: PulseEntity[]) {
  const groups: { type: PulseEntityType; label: string; items: PulseEntity[] }[] = [];
  for (const type of PULSE_ENTITY_TYPES) {
    const items = entities.filter((entity) => entity.type === type);
    if (items.length) {
      groups.push({ type, label: entityTypeMeta[type].plural, items });
    }
  }
  return groups;
}

/* ---------- Резонанс решений ---------- */

export function decisionEchoes(
  decision: PulseDecision,
  context: PulseContext,
): DecisionEcho[] {
  if (decision.anchor.type === "project") {
    return context.entities
      .filter((entity) => entity.key !== decision.anchor.key)
      .map((entity) => ({ entity, reason: "решение уровня проекта" }));
  }
  const list = context.relations[decision.anchor.key] ?? [];
  const seen = new Set<string>();
  const echoes: DecisionEcho[] = [];
  for (const relation of list) {
    if (relation.key === decision.anchor.key || seen.has(relation.key)) continue;
    const entity = context.byKey[relation.key];
    if (!entity) continue;
    seen.add(relation.key);
    echoes.push({ entity, reason: relation.reason });
  }
  return echoes;
}

export function decisionsForEntity(
  entityKeyValue: string,
  state: PulseState,
  context: PulseContext,
): EntityDecision[] {
  const result: EntityDecision[] = [];
  for (const decision of state.decisions) {
    if (decision.status !== "active") continue;
    if (decision.anchor.key === entityKeyValue) {
      result.push({ decision, relation: "direct" });
      continue;
    }
    const echo = decisionEchoes(decision, context).find(
      (item) => item.entity.key === entityKeyValue,
    );
    if (echo) {
      result.push({ decision, relation: "resonant", reason: echo.reason });
    }
  }
  return result;
}

/* ---------- Демо-состояние «Пульса» ---------- */

const DAY = "2026-12-22";

function at(hours: number, minutes: number) {
  return `${DAY}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00.000Z`;
}

function fallbackEntity(
  type: PulseEntityType,
  id: string,
  label: string,
  path?: string,
  tone?: MapTone,
): PulseEntity {
  return {
    key: entityKey(type, id),
    type,
    id,
    label,
    path,
    tone,
    tags: [type],
  };
}

export function createInitialPulseState(context: PulseContext): PulseState {
  const project =
    context.byKey["project:main"] ??
    fallbackEntity("project", "main", context.projectName, context.repo, "amber");
  const taskA =
    context.byKey["task:n24"] ??
    context.entities.find((entity) => entity.type === "task") ??
    fallbackEntity("task", "n24", "NF-24 · AI-диспетчер: проверка блокеров", "NF-24", "amber");
  const taskB =
    context.byKey["task:n42"] ??
    context.entities.filter((entity) => entity.type === "task")[1] ??
    context.entities.find((entity) => entity.type === "task" && entity.key !== taskA.key) ??
    fallbackEntity("task", "n42", "NF-42 · Гонка при смене колонки", "NF-42", "cyan");
  const mapHot =
    context.byKey["map:db-rpc"] ??
    context.entities.find(
      (entity) => entity.type === "map" && (entity.tags ?? []).includes("core"),
    ) ??
    context.entities.find((entity) => entity.type === "map") ??
    fallbackEntity("map", "db-rpc", "public RPC", "supabase/migrations", "rose");
  const mapImport =
    context.byKey["map:api-git-import"] ??
    context.entities.find(
      (entity) => entity.type === "map" && entity.label.toLowerCase().includes("import"),
    ) ??
    mapHot;

  const members: PulseMember[] = [
    {
      id: "alex",
      name: "Алексей",
      initials: demoPeople.alex.initials,
      color: demoPeople.alex.color,
      username: "alexey",
      title: "Создатель проекта",
      role: "owner",
      permissions: permissionsForRole("owner"),
      status: "focus",
      focusKey: taskA.key,
      lastSeenMin: 0,
    },
    {
      id: "mira",
      name: "Мира",
      initials: demoPeople.mira.initials,
      color: demoPeople.mira.color,
      username: "mira",
      title: "Архитектор",
      role: "architect",
      permissions: permissionsForRole("architect"),
      status: "focus",
      focusKey: mapHot.key,
      lastSeenMin: 1,
    },
    {
      id: "oleg",
      name: "Олег",
      initials: demoPeople.oleg.initials,
      color: demoPeople.oleg.color,
      username: "oleg",
      title: "Разработчик",
      role: "builder",
      permissions: permissionsForRole("builder"),
      status: "online",
      focusKey: taskB.key,
      lastSeenMin: 0,
    },
    {
      id: "sofia",
      name: "София",
      initials: "СК",
      color: "from-accent-emerald to-accent-cyan",
      username: "sofia",
      title: "Ревьюер",
      role: "reviewer",
      permissions: permissionsForRole("reviewer"),
      status: "away",
      focusKey: null,
      lastSeenMin: 14,
    },
    {
      id: "timur",
      name: "Тимур",
      initials: "ТВ",
      color: "from-accent-indigo to-accent-violet",
      username: "timur",
      title: "Наблюдатель",
      role: "observer",
      permissions: permissionsForRole("observer"),
      status: "online",
      focusKey: project.key,
      lastSeenMin: 2,
    },
  ];

  const threads: PulseThread[] = [
    {
      id: "t-ai-guard",
      anchor: taskA,
      title: "Контракт проверки блокеров",
      kind: "decision",
      status: "open",
      createdBy: "alex",
      createdAt: at(9, 5),
      lastMessageAt: at(9, 25),
    },
    {
      id: "t-map-rpc",
      anchor: mapHot,
      title: `Почему «${mapHot.label}» — горячая точка`,
      kind: "discussion",
      status: "open",
      createdBy: "mira",
      createdAt: at(9, 55),
      lastMessageAt: at(10, 20),
    },
    {
      id: "t-import",
      anchor: mapImport,
      title: "Импорт репозитория и карта",
      kind: "discussion",
      status: "open",
      createdBy: "oleg",
      createdAt: at(10, 22),
      lastMessageAt: at(10, 31),
    },
    {
      id: "t-race",
      anchor: taskB,
      title: "Гонка при смене колонки",
      kind: "signal",
      status: "open",
      createdBy: "oleg",
      createdAt: at(10, 36),
      lastMessageAt: at(10, 44),
    },
    {
      id: "t-sprint",
      anchor: project,
      title: "Планёрка: Sprint 12",
      kind: "question",
      status: "open",
      createdBy: "alex",
      createdAt: at(11, 0),
      lastMessageAt: at(11, 12),
    },
  ];

  const messages: PulseMessage[] = [
    {
      id: "m1",
      threadId: "t-ai-guard",
      authorId: "mira",
      kind: "message",
      body: "Проверка блокеров должна жить в БД, а не только в UI — иначе вебхук или MCP обойдут инвариант.",
      createdAt: at(9, 12),
      reactions: { "✅": ["alex"] },
    },
    {
      id: "m2",
      threadId: "t-ai-guard",
      authorId: "alex",
      kind: "question",
      body: "Если задача заблокирована, но блокер в колонке review — это ещё блокер?",
      createdAt: at(9, 18),
      reactions: { "🤔": ["mira", "oleg"] },
    },
    {
      id: "m3",
      threadId: "t-ai-guard",
      authorId: "mira",
      kind: "message",
      body: "Да. Пока статус не done — блокер открыт. Это стоит закрепить решением, чтобы не спорить дважды.",
      createdAt: at(9, 21),
      reactions: {},
    },
    {
      id: "m4",
      threadId: "t-ai-guard",
      authorId: "mira",
      kind: "decision",
      body: "Решение: блокер считается открытым, пока его статус не done. Проверка — на уровне БД и AI-диспетчера.",
      createdAt: at(9, 25),
      decisionId: "d1",
      reactions: { "🔥": ["alex", "oleg"], "✅": ["alex"] },
    },
    {
      id: "m5",
      threadId: "t-map-rpc",
      authorId: "oleg",
      kind: "signal",
      body: `Через «${mapHot.label}» проходит несколько маршрутов. Любая миграция без тестов может задеть всё сразу.`,
      createdAt: at(10, 2),
      reactions: { "👀": ["alex", "mira"] },
    },
    {
      id: "m6",
      threadId: "t-map-rpc",
      authorId: "alex",
      kind: "message",
      body: "Добавил контрактные тесты на materialize_repo, но finding_to_task пока без покрытия.",
      createdAt: at(10, 8),
      reactions: {},
    },
    {
      id: "m7",
      threadId: "t-map-rpc",
      authorId: "mira",
      kind: "question",
      body: "Может, вынести finding_to_task в отдельную функцию с явным owner и не смешивать с публичным RPC?",
      createdAt: at(10, 12),
      reactions: { "🤔": ["alex"] },
    },
    {
      id: "m12",
      threadId: "t-map-rpc",
      authorId: "mira",
      kind: "decision",
      body: `Решение по кругу: «${mapHot.label}» получает контрактные тесты и явного owner до следующего релиза.`,
      createdAt: at(10, 20),
      decisionId: "d2",
      reactions: { "✅": ["alex", "oleg"] },
    },
    {
      id: "m8",
      threadId: "t-import",
      authorId: "oleg",
      kind: "message",
      body: "Карта проекта строится после импорта — надо обсудить, что делать с репозиториями без тестов.",
      createdAt: at(10, 24),
      reactions: {},
    },
    {
      id: "m9",
      threadId: "t-import",
      authorId: "alex",
      kind: "message",
      body: "Добавим в карту инсайт «щит» и предложим тесты как задачи в канбан.",
      createdAt: at(10, 31),
      reactions: { "✅": ["oleg"] },
    },
    {
      id: "m10",
      threadId: "t-race",
      authorId: "oleg",
      kind: "signal",
      body: "Воспроизвёл: два клиента меняют колонку одновременно, второй перезаписывает первый.",
      createdAt: at(10, 40),
      reactions: { "🔥": ["alex"] },
    },
    {
      id: "m11",
      threadId: "t-race",
      authorId: null,
      kind: "system",
      body: "Мира передала эстафету Алексею: проверь optimistic lock по updated_at — контекст в этой нити.",
      createdAt: at(10, 44),
      reactions: {},
      meta: { handoffId: "hf1" },
    },
    {
      id: "m13",
      threadId: "t-sprint",
      authorId: "alex",
      kind: "question",
      body: "Что важнее в этом спринте: живая карта проекта или realtime для канбана?",
      createdAt: at(11, 4),
      reactions: { "🤔": ["mira", "oleg"] },
    },
    {
      id: "m14",
      threadId: "t-sprint",
      authorId: "mira",
      kind: "message",
      body: "Карта уже даёт ценность в демо. Realtime можно запускать после неё, но с контрактом на решения.",
      createdAt: at(11, 12),
      reactions: { "✅": ["alex"] },
    },
  ];

  const decisions: PulseDecision[] = [
    {
      id: "d1",
      threadId: "t-ai-guard",
      messageId: "m4",
      anchor: taskA,
      title: "Блокер открыт, пока статус не done",
      status: "active",
      resolvedBy: "mira",
      resolvedAt: at(9, 25),
    },
    {
      id: "d2",
      threadId: "t-map-rpc",
      messageId: "m12",
      anchor: mapHot,
      title: `Контракт «${mapHot.label}» и явный owner`,
      status: "active",
      resolvedBy: "mira",
      resolvedAt: at(10, 20),
    },
  ];

  const huddles: PulseHuddle[] = [
    {
      id: "hd1",
      threadId: "t-map-rpc",
      anchor: mapHot,
      title: `Контракт «${mapHot.label}»`,
      agenda: "Как снизить риск и не сломать маршруты?",
      status: "closed",
      createdBy: "mira",
      createdAt: at(10, 12),
      closesAt: at(10, 17),
      closedAt: at(10, 20),
      votes: { mira: "yes", alex: "yes", oleg: "no" },
      outcomeDecisionId: "d2",
    },
  ];

  const handoffs: PulseHandoff[] = [
    {
      id: "hf1",
      threadId: "t-race",
      anchor: taskB,
      fromId: "mira",
      toId: "alex",
      note: "Проверь optimistic lock по updated_at — контекст в этой нити.",
      status: "pending",
      createdAt: at(10, 44),
    },
  ];

  const invites: PulseInvite[] = [
    {
      id: "inv1",
      email: "daria@nodifly.dev",
      name: "Даша",
      role: "builder",
      permissions: permissionsForRole("builder"),
      token: "pulse-demo-invite",
      status: "pending",
      createdBy: "alex",
      createdAt: at(8, 30),
    },
  ];

  return {
    version: 1,
    projectKey: context.projectKey,
    currentUserId: "alex",
    members,
    threads,
    messages,
    decisions,
    huddles,
    handoffs,
    invites,
  };
}
