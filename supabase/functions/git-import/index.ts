import {
  userClient,
  run,
  json,
  endpoint,
  secret,
  checked,
} from "../_shared/supabase.ts";
import { adapterFor } from "../_shared/providers.ts";
import { materializeRepo, repoPlan } from "../_shared/entities.ts";
Deno.serve((req) =>
  endpoint(req, async () => {
    const user = userClient(req);
    const { integrationId, repoUrl, provider, owner, name } = await req
      .json()
      .catch(() => ({}));
    if (!integrationId && !repoUrl)
      return json({ error: "Missing repository" }, 400);
    let q = user
      .schema("git").from("integrations")
      .select("id,project_id,provider,repo_owner,repo_name")
      .eq("sync_enabled", true);
    q = integrationId ? q.eq("id", integrationId) : q.eq("repo_url", repoUrl);
    if (provider) q = q.eq("provider", provider);
    if (owner) q = q.eq("repo_owner", owner);
    if (name) q = q.eq("repo_name", name);
    const row = checked(await q.maybeSingle());
    if (!row) return json({ error: "Integration unavailable" }, 404);
    const projectId = row.project_id;
    return run(
      user,
      {
        projectId,
        kind: "generate_subtasks",
        model: "git-snapshot",
        input: { integrationId: row.id },
      },
      async (db) => {
        const token = await secret(db, row.id, false);
        const snapshot = await adapterFor(row.provider).getSnapshot({
          provider: row.provider,
          token,
          owner: row.repo_owner,
          name: row.repo_name,
          baseUrl: Deno.env.get("GITEA_BASE_URL"),
        });
        const plan = repoPlan(
          row.id,
          row.repo_name,
          row.provider === "gitlab",
          snapshot,
        );
        const counts = await materializeRepo(db, { projectId, plan });
        checked(
          await db
            .schema("git").from("integrations")
            .update({
              default_branch: snapshot.defaultBranch,
              last_synced_at: new Date().toISOString(),
            })
            .eq("id", row.id),
        );
        return { counts };
      },
    );
  }),
);
