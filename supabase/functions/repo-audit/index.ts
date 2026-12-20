import {
  checked,
  endpoint,
  json,
  run,
  secret,
  userClient,
} from "../_shared/supabase.ts";
import { adapterFor, type RepoSnapshot } from "../_shared/providers.ts";
import { materializeRepo, repoPlan } from "../_shared/entities.ts";

const manifests = new Map<string, [string, string[]]>([
  ["package.json", ["npm", [
    "package-lock.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "bun.lock",
    "bun.lockb",
    "npm-shrinkwrap.json",
  ]]],
  ["pyproject.toml", ["pip", ["uv.lock", "poetry.lock", "pdm.lock"]]],
  ["requirements.txt", ["pip", []]],
  ["go.mod", ["go", []]],
  ["Cargo.toml", ["cargo", ["Cargo.lock"]]],
  ["composer.json", ["composer", ["composer.lock"]]],
]);
function analyze(s: RepoSnapshot) {
  const paths = new Set(s.tree);
  const dependencies = [];
  for (const path of [...paths].sort()) {
    const name = path.slice(path.lastIndexOf("/") + 1);
    const manifest = manifests.get(name);
    if (!manifest) continue;
    const [ecosystem, locks] = manifest;
    const weak = locks.length > 0 &&
      !locks.some((lock) =>
        paths.has(lock) || paths.has(path.slice(0, -name.length) + lock)
      );
    dependencies.push({
      name: path,
      ecosystem,
      scope: "runtime",
      version: null,
      weak,
      reason: weak
        ? "В снимке не виден lock-файл рядом с манифестом или в корне"
        : null,
    });
    if (dependencies.length === 100) break;
  }
  const findings: {
    kind: string;
    title: string;
    detail: string;
    severity: string;
    evidence: object;
  }[] = [];
  const languages = Object.keys(s.languages).length;
  if (
    paths.size &&
    (languages || s.tree.some((p) => /\.(js|ts|py|go|rs|php|java)$/.test(p))) &&
    !s.tree.some((p) =>
      /(^|[\/._-])(__tests__|tests?|specs?|e2e)([\/._-]|$)/i.test(p)
    )
  ) {
    findings.push({
      kind: "missing_test",
      severity: "low",
      title: "Проверить наличие тестов",
      detail:
        "В доступной части дерева нет типичных имён тестов. Уточните расположение тестового набора и команду запуска.",
      evidence: { paths: paths.size, languages },
    });
  }
  const weak = dependencies.filter((d) => d.weak).length;
  if (weak) {
    findings.push({
      kind: "weak_dependency",
      severity: "low",
      title: "Проверить фиксацию версий",
      detail: "Сверьте правила сборки и lock-файлы рабочего пространства.",
      evidence: { manifestsWithoutVisibleLock: weak },
    });
  }
  const texts = [
    ...s.commits.map((c) => c.message),
    ...s.pulls.map((p) => p.title),
    ...s.issues.map((i) => i.title + " " + (i.body ?? "")),
  ];
  const count = (re: RegExp) =>
    texts.reduce((sum, text) => sum + (text.match(re)?.length ?? 0), 0);
  const todo = count(/\bTODO\b/gi), fixme = count(/\bFIXME\b/gi);
  if (todo + fixme) {
    findings.push({
      kind: "debt",
      severity: "low",
      title: "Разобрать TODO и FIXME",
      detail:
        "Сверьте упоминания в истории Git, PR и issues с открытыми задачами.",
      evidence: { todo, fixme },
    });
  }
  const mentions = count(/\boutdated (?:deps|dependencies|packages)\b/gi);
  if (mentions) {
    findings.push({
      kind: "outdated_dep",
      severity: "info",
      title: "Проверить актуальность зависимостей",
      detail:
        "В истории есть упоминания устаревших зависимостей. Текущие версии неизвестны.",
      evidence: { mentions },
    });
  }
  return { dependencies, findings };
}

const uuid = (v: unknown) =>
  typeof v === "string" && /^[\da-f]{8}-([\da-f]{4}-){3}[\da-f]{12}$/i.test(v);
Deno.serve((req) =>
  endpoint(req, async () => {
    const user = userClient(req);
    const { projectId, integrationId, repoUrl } = await req.json().catch(() =>
      null
    ) ?? {};
    if (
      !uuid(projectId) || (integrationId === undefined
        ? typeof repoUrl !== "string" || !repoUrl.trim() ||
          repoUrl.length > 2048
        : !uuid(integrationId) || repoUrl !== undefined)
    ) return json({ error: "Invalid input" }, 400);
    const q = user.schema("git").from("integrations").select(
      "id,provider,repo_owner,repo_name",
    ).eq("project_id", projectId).eq("sync_enabled", true);
    const rows = checked(
      await (integrationId
        ? q.eq("id", integrationId)
        : q.eq("repo_url", repoUrl)).limit(2),
    )!;
    if (rows.length !== 1) {
      return json({ error: "Specify an active integration" }, 404);
    }
    const row = rows[0];
    return run(user, {
      projectId,
      kind: "generate_subtasks",
      model: "repo-heuristics",
      input: { integrationId: row.id },
    }, async (db, runId) => {
      const snapshot = await adapterFor(row.provider).getSnapshot({
        provider: row.provider,
        owner: row.repo_owner,
        name: row.repo_name,
        token: await secret(db, row.id, false),
        baseUrl: Deno.env.get("GITEA_BASE_URL"),
      });
      const { dependencies, findings } = analyze(snapshot);
      const plan = repoPlan(
        row.id,
        row.repo_name,
        row.provider === "gitlab",
        snapshot,
      );
      const overview = plan.nodes[0];
      const key = (kind: string) => `${row.id}:audit:${kind}`;
      plan.nodes = [overview];
      plan.edges = [];
      for (const f of findings) {
        plan.nodes.push({
          key: key(f.kind),
          parent: overview.key,
          type: "task",
          stage: "backlog",
          title: f.title,
          content: f.detail,
          generatedByAi: false,
        });
      }
      const counts = await materializeRepo(db, { projectId, plan });
      // Каждая проверка сохраняет отдельный снимок; задачи общие для повторных наблюдений.
      if (findings.length) {
        const nodes = checked(
          await db.schema("graph").from("nodes").select("id,metadata").eq(
            "project_id",
            projectId,
          ).in("metadata->>importKey", findings.map((f) => key(f.kind))),
        )!;
        const ids = new Map(nodes.map((n) => [n.metadata.importKey, n.id]));
        const records = findings.map((f) => {
          const node_id = ids.get(key(f.kind));
          if (!node_id) throw Error("Missing audit task");
          return {
            ...f,
            node_id,
            project_id: projectId,
            ai_run_id: runId,
            evidence: { ...f.evidence, integrationId: row.id },
          };
        });
        checked(await db.schema("ai").from("analysis_findings").insert(records));
      }
      if (dependencies.length) {
        checked(
          await db.schema("ai").from("dependency_entries").insert(
            dependencies.map((d) => ({
              ...d,
              project_id: projectId,
              evidence: {
                integrationId: row.id,
                runId,
                source: "manifest-path",
              },
            })),
          ),
        );
      }
      return {
        counts,
        findings: findings.length,
        dependencies: dependencies.length,
      };
    });
  })
);
