import type { DemoEdge, DemoNode } from "@/lib/demo/data";

export type AgentRole = "dispatcher" | "builder" | "reviewer" | "analyst";
export type AgentScope = "context" | "code" | "review" | "release" | "docs";
export type Permission = "read" | "propose" | "write" | "release";

export type AgentAction = {
  id: string;
  agentId: string;
  taskId: string;
  taskKey: string;
  kind: "analyze" | "propose" | "edit" | "verify" | "release";
  summary: string;
  state: "logged" | "pending" | "approved" | "rejected";
  needsApproval: boolean;
  minutesAgo: number;
};

export type Agent = {
  id: string;
  name: string;
  role: AgentRole;
  roleLabel: string;
  scope: AgentScope;
  scopeLabel: string;
  autonomy: number;
  permissions: Permission[];
  status: "active" | "idle" | "awaiting_approval";
  color: "cyan" | "violet" | "emerald" | "amber" | "rose";
  runs: number;
  tokens: number;
  costUsd: number;
  actions: AgentAction[];
};

export type AgentModel = {
  agents: Agent[];
  actions: AgentAction[];
  pending: number;
  totalRuns: number;
  totalCost: number;
  totalTokens: number;
};

type Profile = Omit<Agent, "autonomy" | "status" | "runs" | "tokens" | "costUsd" | "actions">;
const profiles: Profile[] = [
  {
    id: "blockers", name: "Маяк", role: "dispatcher", roleLabel: "Диспетчер",
    scope: "context", scopeLabel: "Контекст", color: "rose", permissions: ["read", "propose"],
  },
  {
    id: "builder", name: "Мастер", role: "builder", roleLabel: "Сборщик",
    scope: "code", scopeLabel: "Код", color: "cyan", permissions: ["read", "write"],
  },
  {
    id: "reviewer", name: "Дозор", role: "reviewer", roleLabel: "Ревьюер",
    scope: "review", scopeLabel: "Проверка", color: "violet", permissions: ["read", "propose", "write"],
  },
  {
    id: "analyst", name: "Архив", role: "analyst", roleLabel: "Аналитик",
    scope: "docs", scopeLabel: "Документы", color: "emerald", permissions: ["read"],
  },
];

function hash(text: string) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) {
    value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  }
  return value >>> 0;
}

function status(runs: number, actions: AgentAction[]): Agent["status"] {
  if (actions.some((action) => action.state === "pending")) return "awaiting_approval";
  return runs > 20 ? "active" : "idle";
}

function aggregate(agents: Agent[]): AgentModel {
  const actions = agents.flatMap((agent) => agent.actions).sort((a, b) => a.minutesAgo - b.minutesAgo);
  return {
    agents, actions,
    pending: actions.filter((action) => action.state === "pending").length,
    totalRuns: agents.reduce((sum, agent) => sum + agent.runs, 0),
    totalTokens: agents.reduce((sum, agent) => sum + agent.tokens, 0),
    totalCost: Math.round(agents.reduce((sum, agent) => sum + agent.costUsd, 0) * 100) / 100,
  };
}

const kinds: Record<AgentRole, AgentAction["kind"]> = {
  dispatcher: "analyze", builder: "edit", reviewer: "verify", analyst: "analyze",
};

export function buildAgentModel(tasks: DemoNode[], edges: DemoEdge[], project: { key: string; name: string }): AgentModel {
  let index = 0;
  return aggregate(profiles.map((profile) => {
    const { id, role } = profile;
    const autonomy = 40 + hash(id + project.key) % 55;
    const permissions = [...profile.permissions];
    if (autonomy >= 80) permissions.push("release");
    const runs = 6 + hash(id) % 40;
    const tokens = 900 + hash(id + "t") % 4000;
    const kind = kinds[role];
    const actions: AgentAction[] = [];
    for (const task of tasks) {
      if (actions.length === 3) break;
      if (hash(id + task.id) % 3 !== 0) continue;
      const actionId = `${id}:${task.id}`;
      const needsApproval = task.status !== "done" && (kind === "edit" || kind === "release")
        && (!permissions.includes("write") || autonomy < 75)
        && !actions.some((action) => action.needsApproval);
      const summaries = {
        dispatcher: edges.some((edge) => edge.targetId === task.id && edge.relation === "blocks")
          ? `Проверил зависимости задачи ${task.key}.` : `Проверил задачу ${task.key} на блокеры.`,
        builder: `Подготовил изменения кода для ${task.key}.`,
        reviewer: `Сверил результат с требованиями ${task.key}.`,
        analyst: `Изучил документы по задаче ${task.key}.`,
      };
      actions.push({
        id: actionId, agentId: id, taskId: task.id, taskKey: task.key, kind,
        summary: summaries[role], needsApproval, state: needsApproval ? "pending" : "logged",
        minutesAgo: 10 + index++ * 7 + hash(actionId) % 20,
      });
    }
    return {
      ...profile, autonomy, permissions, runs, tokens, actions,
      costUsd: Math.round(tokens * 0.00002 * 100) / 100, status: status(runs, actions),
    };
  }));
}

export function updateActionState(state: AgentModel, actionId: string, next: "approved" | "rejected"): AgentModel {
  return aggregate(state.agents.map((agent) => {
    const actions = agent.actions.map((action) => action.id === actionId && action.state === "pending"
      ? { ...action, state: next, needsApproval: false } : action);
    return { ...agent, actions, status: status(agent.runs, actions) };
  }));
}
