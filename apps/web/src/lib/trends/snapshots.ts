import { demoEdges, getOpenBlockers, type DemoEdge, type DemoNode } from "@/lib/demo/data";

export type Snapshot = { label: string; progress: number; blockers: number; cost: number };

function hash(text: string) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) {
    value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  }
  return value >>> 0;
}

export function buildSnapshots(tasks: DemoNode[], project: { key: string; progress: number }, edges: DemoEdge[] = demoEdges): Snapshot[] {
  const open = new Set(tasks.flatMap((task) => getOpenBlockers(task.id, tasks, edges).map((node) => node.id)));
  const weeklyCost = 9000 + hash(project.key) % 9000;
  const points = Array.from({ length: 6 }, (_, i) => ({
    label: `Неделя ${i + 1}`,
    progress: Math.min(100, Math.max(0, project.progress - (5 - i) * (3 + hash(project.key + i) % 4))),
    blockers: Math.round((open.size * (i + 1)) / 6),
    cost: (i + 1) * weeklyCost,
  }));
  // Пока в графе есть открытые блокеры, движение стоит: держим
  // последние недели на текущем прогрессе, чтобы предупреждение о
  // застое опиралось на реальные данные, а не на ровный рост.
  if (open.size > 0) {
    const frozen = Math.min(3, open.size + 1);
    for (let i = points.length - frozen; i < points.length; i++) points[i].progress = project.progress;
  }
  return points;
}

export function detectStall(snapshots: Snapshot[]) {
  const last = snapshots.at(-1);
  if (!last) return { stalled: false, weeks: 0, message: "Пока нет данных о прогрессе." };
  let weeks = 0;
  for (let i = snapshots.length - 1; i >= 0 && snapshots[i].progress === last.progress; i--) weeks++;
  const stalled = weeks >= 3;
  const delta = last.progress - snapshots[Math.max(0, snapshots.length - 4)].progress;
  const message = stalled
    ? `Стоит на ${last.progress}% уже ${weeks} ${weeks < 5 ? "недели" : "недель"} — проверьте блокеры.`
    : `Движение есть: ${delta >= 0 ? "+" : ""}${delta}% за 3 недели.`;
  return { stalled, weeks, message };
}
