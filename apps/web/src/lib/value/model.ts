import type { DemoEdge, DemoNode, DemoStatus } from "@/lib/demo/data";

export type ValueKind = "money" | "reputation";
export type TaskValue = {
  taskId: string;
  key: string;
  title: string;
  kind: ValueKind;
  amount: number;
  tier: "low" | "medium" | "high";
  status: DemoStatus;
  reason: string;
};
export type FunnelStage = { key: DemoStatus; label: string; tasks: number; money: number };
export type ValueModel = {
  moneyInPlay: number;
  earned: number;
  potential: number;
  reputationPoints: number;
  conversion: number;
  tasks: TaskValue[];
  funnel: FunnelStage[];
  nextAction: { taskKey: string; title: string; why: string; kind: ValueKind } | null;
  momentum: {
    streakDays: number;
    activeDays: number;
    weekBars: number[];
    trend: "up" | "flat";
    todayValue: number;
  };
  reputation: {
    score: number;
    level: string;
    next: string;
    levelProgress: number;
    signals: { label: string; points: number }[];
  };
};

const stages: Record<DemoStatus, string> = {
  backlog: "Идея",
  todo: "Оффер",
  in_progress: "В деле",
  review: "Проверка",
  done: "Готово",
};
const amounts = {
  money: { urgent: 150000, high: 90000, medium: 45000, low: 18000 },
  reputation: { urgent: 80, high: 55, medium: 35, low: 20 },
};
const levels = ["Новичок", "Практик", "Профи", "Эксперт", "Легенда"];

function hash(text: string) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) {
    value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  }
  return value >>> 0;
}

function valueKind(task: DemoNode): ValueKind {
  if (task.tags.some((tag) => /оплат|деньг|продаж|оффер|offer|релиз|release|монетизац/i.test(tag))) return "money";
  if (task.tags.some((tag) => /портфол|докум|docs|репутац|публик|контент|кейс|case|стать|blog/i.test(tag))) return "reputation";
  return hash(task.id) % 3 === 0 ? "reputation" : "money";
}

function taskValue(task: DemoNode): TaskValue {
  const kind = valueKind(task);
  const amount = amounts[kind][task.priority];
  const [high, medium] = kind === "money" ? [90000, 40000] : [55, 35];
  const reason = kind === "money"
    ? "Деньги: закрытие приближает оплату за результат."
    : "Репутация: пойдёт в публичное доказательство.";
  return {
    taskId: task.id, key: task.key, title: task.title, kind, amount,
    tier: amount >= high ? "high" : amount >= medium ? "medium" : "low",
    status: task.status,
    reason: `${stages[task.status]} · ${reason}`,
  };
}

export function buildValueModel(
  tasks: DemoNode[],
  edges: DemoEdge[],
  project: { key: string; name: string; progress: number },
): ValueModel {
  const values = tasks.map(taskValue);
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const blocked = new Set(edges
    .filter((edge) => edge.relation === "blocks" && byId.get(edge.sourceId)?.status !== "done")
    .map((edge) => edge.targetId));
  const priority = (task: TaskValue) => amounts.money[byId.get(task.taskId)!.priority];
  const open = values.filter((task) => task.status !== "done").sort((a, b) =>
    b.amount - a.amount || priority(b) - priority(a) || hash(a.taskId) - hash(b.taskId),
  );
  const ready = open.find((task) => !blocked.has(task.taskId));
  const action = ready ?? open.find((task) => task.status === "in_progress");

  const funnel = (Object.keys(stages) as DemoStatus[]).map((key) => {
    const rows = values.filter((task) => task.status === key);
    const money = rows.reduce((sum, task) => sum + (task.kind === "money" ? task.amount : 0), 0);
    return { key, label: stages[key], tasks: rows.length, money };
  });
  const { tasks: doneCount, money: earned } = funnel.find((stage) => stage.key === "done")!;
  const moneyInPlay = funnel.reduce((sum, stage) => sum + stage.money, 0);
  const reputationTasks = values.filter((task) => task.kind === "reputation");
  const docsCount = tasks.filter((task) => task.type === "doc" || task.tags.some((tag) => /докум|docs/i.test(tag))).length;
  const signals = [
    { label: "Закрыто задач", points: doneCount * 6 },
    { label: "Доказательств", points: docsCount * 4 },
    { label: "Репутационных задач", points: reputationTasks.length * 3 },
  ];
  const seed = hash(project.key);
  const score = Math.min(100, signals.reduce((sum, signal) => sum + signal.points, seed % 8));
  const level = Math.min(4, Math.floor(score / 20));
  const weekBars = Array.from({ length: 7 }, (_, i) => 8 + hash(project.key + i) % 30);
  const todayValue = values.reduce((sum, task, i) =>
    task.kind === "money" && task.status === "in_progress" && tasks[i].progress >= 50
      ? sum + task.amount : sum, 0);

  return {
    moneyInPlay, earned, potential: moneyInPlay - earned,
    reputationPoints: reputationTasks.reduce((sum, task) => sum + task.amount, 0),
    conversion: Math.round(100 * doneCount / Math.max(1, tasks.length)),
    tasks: values,
    funnel,
    nextAction: action ? {
      taskKey: action.key, title: action.title, kind: action.kind,
      why: ready ? "Блокеров нет — можно закрыть и получить ценность."
        : "В работе — дожмите, чтобы получить ценность.",
    } : null,
    momentum: {
      streakDays: 3 + seed % 16,
      activeDays: 6 + hash(project.name) % 20,
      weekBars, trend: weekBars[6] >= weekBars[0] ? "up" : "flat", todayValue,
    },
    reputation: {
      score, level: levels[level], next: levels[Math.min(4, level + 1)],
      levelProgress: (score % 20) * 5, signals,
    },
  };
}
