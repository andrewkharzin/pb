import type { DemoNode, DemoEdge } from "@/lib/demo/data";
import { generatePlan, generatePlanFromRepo, type Dispatcher, type GeneratedPlan } from "@/lib/onboarding/plan";
import { repoProfile, type RepoAnalysis } from "@/lib/repo/analyze";
import { audit, type ProjectFile } from "./audit";
import { dependencies } from "./dependencies";
import { buildProjectMap, type ProjectMap } from "./map";

export type Reality = "works" | "broken" | "debt" | "unknown";
export type FindingKind = "vulnerability" | "debt" | "weak_dependency" | "dead_code" | "missing_test" | "outdated_dep" | "insecure_config";
export type Finding = {
  id: string; kind: FindingKind; severity: "info" | "low" | "medium" | "high" | "critical";
  title: string; detail: string; evidence: { file?: string; line?: number; pkg?: string; version?: string };
  nodeKey?: string; state: "open" | "accepted" | "dismissed" | "fixed";
};
export type Dependency = {
  id: string; name: string; version: string; ecosystem: "npm" | "pip" | "go" | "cargo" | "composer" | "other";
  scope: "runtime" | "dev" | "peer"; parentId?: string; weak?: boolean; reason?: string;
};
export type Blueprint = {
  source: "idea" | "repo" | "service"; project: { name: string; key: string; description: string };
  tasks: DemoNode[]; edges: DemoEdge[]; findings: Finding[]; dependencies: Dependency[];
  dispatchers: Dispatcher[]; reality: Record<string, Reality>;
  /** Карта проекта: строится после импорта репозитория. */
  map?: ProjectMap;
};

function assemble({ project, tasks, edges, dispatchers }: GeneratedPlan, source: Blueprint["source"]): Blueprint {
  return { project, tasks, edges, dispatchers, source, findings: [], dependencies: [],
    reality: Object.fromEntries(tasks.map(t => [t.key, "unknown" as const])) };
}

export function fromIdea(idea: string, plan = generatePlan(idea)) {
  return assemble(plan, "idea");
}

export function fromRepo(analysis: RepoAnalysis & { files?: ProjectFile[] }, plan = generatePlanFromRepo(repoProfile(analysis.source, analysis))) {
  const result = assemble(plan, "repo");
  const files = analysis.files ?? [];
  result.map = buildProjectMap(analysis);
  result.dependencies = dependencies(files);
  result.findings = audit(files, result.dependencies, files.some(f => /(?:package-lock.json|yarn.lock|pnpm-lock.yaml|go.sum|\.lock)$/.test(f.path)));
  for (const t of result.tasks) {
    if (t.git?.length || t.type === "commit" || t.tags.includes("git")) result.reality[t.key] = "works";
  }
  for (const finding of result.findings) {
    const path = finding.evidence.file ?? "";
    const area = analysis.areas.findIndex(a => [a.kind, ...a.modules].some(m => path.includes(m)));
    const node = result.tasks[area < 0 ? 1 : area + 2];
    finding.nodeKey = node.key;
    result.reality[node.key] = "debt";
  }
  return result;
}

export function withInspection(plan: GeneratedPlan, { source, findings, dependencies, reality, map }: Blueprint): GeneratedPlan {
  return { ...plan, inspection: { source, findings, dependencies, reality, map } };
}

export function subtaskTree(tasks: DemoNode[]) {
  const children = new Map<string, DemoNode[]>();
  const parents = tasks.filter(task => {
    if (!task.parentId) return true;
    const group = children.get(task.parentId) ?? [];
    group.push(task);
    children.set(task.parentId, group);
    return false;
  });
  return { parents, children };
}

export function parentProgress(children: DemoNode[]) {
  const done = children.filter(t => t.status === "done").length;
  return { done, total: children.length, percent: children.length ? Math.round(done * 100 / children.length) : 0 };
}
