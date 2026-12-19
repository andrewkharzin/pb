import { checked, type Client } from "./supabase.ts";
import type { RepoSnapshot } from "./providers.ts";
const statuses = ["backlog", "todo", "in_progress", "review", "done"] as const;
type Stage = (typeof statuses)[number];
type NodePlan = {
  key: string;
  type:
    | "task"
    | "bug"
    | "story"
    | "epic"
    | "doc"
    | "commit"
    | "branch"
    | "pull_request"
    | "merge_request"
    | "release";
  stage: Stage;
  title: string;
  content?: string;
  url?: string;
  parent?: string;
  generatedByAi?: boolean;
};
export type Plan = {
  project: { name: string };
  stages: { key: Stage; name: string; position: number }[];
  nodes: NodePlan[];
  edges: {
    source: string;
    target: string;
    relation: "implemented_by" | "documented_in" | "blocks";
  }[];
};
export function repoPlan(
  id: string,
  name: string,
  gitlab: boolean,
  s: RepoSnapshot,
): Plan {
  const nodes: NodePlan[] = [],
    edges: Plan["edges"] = [];
  const areas = [
    ...new Set(
      s.tree.filter((p) => p.includes("/")).map((p) => p.split("/")[0]),
    ),
  ].slice(0, 24);
  const overview = `${id}:overview`;
  nodes.push({
    key: overview,
    type: "doc",
    title: name,
    stage: "backlog",
    content: [
      s.defaultBranch,
      Object.keys(s.languages).join(", "),
      ...areas,
    ].join("\n"),
  });
  for (const i of s.issues) {
    const key = `${id}:issue:${i.number}`;
    nodes.push({
      key,
      type: i.labels?.some((l) => /^bug$/i.test(l)) ? "bug" : "task",
      title: i.title,
      content: i.body?.slice(0, 16000),
      stage: ["closed", "resolved"].includes(i.state) ? "done" : "todo",
      url: i.url,
    });
    edges.push({ source: key, target: overview, relation: "documented_in" });
  }
  function implementation(node: NodePlan) {
    nodes.push(node);
    for (const match of (node.content ?? node.title).matchAll(
      /(?:^|\s)#(\d+)\b/g,
    )) {
      if (s.issues.some((i) => i.number === Number(match[1])))
        edges.push({
          source: `${id}:issue:${match[1]}`,
          target: node.key,
          relation: "implemented_by",
        });
    }
  }
  for (const p of s.pulls)
    implementation({
      key: `${id}:pull:${p.number}`,
      type: gitlab ? "merge_request" : "pull_request",
      title: p.title,
      stage: p.merged ? "done" : "review",
      url: p.url,
    });
  for (const c of s.commits)
    implementation({
      key: `${id}:commit:${c.sha}`,
      type: "commit",
      title: c.message.split("\n")[0].trim() || c.sha,
      content: c.message,
      stage: "done",
      url: c.url,
    });
  for (const b of s.branches)
    nodes.push({
      key: `${id}:branch:${b}`,
      type: "branch",
      title: b,
      stage: "in_progress",
    });
  for (const r of s.releases)
    nodes.push({
      key: `${id}:release:${r.tag}`,
      type: "release",
      title: r.name?.trim() || r.tag,
      stage: "done",
      url: r.url,
    });
  return {
    project: { name },
    stages: statuses.map((key, position) => ({
      key,
      position,
      name: ["Бэклог", "К выполнению", "В работе", "Ревью", "Готово"][position],
    })),
    nodes,
    edges,
  };
}
export async function materializeRepo(
  admin: Client,
  { projectId, plan }: { projectId: string; plan: Plan },
): Promise<{ boards: number; columns: number; nodes: number; edges: number }> {
  const nodes = [...plan.nodes].sort(
    (a, b) => Number(!!a.parent) - Number(!!b.parent),
  );
  if (
    plan.stages.length !== 5 ||
    statuses.some((k) => !plan.stages.some((s) => s.key === k))
  )
    throw Error("Invalid stages");
  return checked(
    await admin.rpc("materialize_repo", {
      p_project: projectId,
      p_plan: { ...plan, nodes },
    }),
  );
}
