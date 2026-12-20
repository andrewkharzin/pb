import {
  adminClient,
  checked,
  endpoint,
  json,
  secret,
} from "../_shared/supabase.ts";
import {
  adapterFor,
  parseAutolink,
  type GitProvider,
} from "../_shared/providers.ts";
const headers = {
  github: ["X-GitHub-Delivery", "X-GitHub-Event"],
  gitlab: ["Idempotency-Key", "X-Gitlab-Event"],
  gitea: ["X-Gitea-Delivery", "X-Gitea-Event"],
  bitbucket: ["X-Request-UUID", "X-Event-Key"],
};
type EventItem = { type: string; id: string; text: string; url?: string };
function items(p: Record<string, any>, provider: GitProvider) {
  const result: EventItem[] = [];
  const changes = p.push?.changes ?? [];
  for (const c of [
    ...(p.commits ?? []),
    ...changes.flatMap((change: any) => change.commits ?? []),
  ]) {
    result.push({
      type: "commit",
      id: c.id ?? c.hash,
      text: c.message ?? "",
      url: c.url ?? c.links?.html?.href,
    });
  }
  const attrs = p.object_attributes;
  const issue = p.issue ?? (p.object_kind === "issue" ? attrs : null);
  const pull =
    p.pull_request ??
    p.pullrequest ??
    (p.object_kind === "merge_request" ? attrs : null);
  const obj = pull ?? issue;
  if (obj)
    result.push({
      type: pull
        ? provider === "gitlab"
          ? "merge_request"
          : "pull_request"
        : "issue",
      id: String(obj.iid ?? obj.number ?? obj.id),
      text: [
        obj.title,
        obj.body,
        obj.description,
        obj.head?.ref,
        obj.source_branch,
        obj.source?.branch?.name,
      ].join(" "),
      url: obj.html_url ?? obj.links?.html?.href ?? obj.url,
    });
  const branch = p.ref?.startsWith("refs/heads/") ? p.ref.slice(11) : null;
  if (branch) result.push({ type: "branch", id: branch, text: branch });
  for (const change of changes)
    if (change.new?.type === "branch")
      result.push({
        type: "branch",
        id: change.new.name,
        text: change.new.name,
      });
  return result;
}
Deno.serve((req) =>
  endpoint(req, async () => {
    const params = new URL(req.url).searchParams;
    const provider = params.get("provider") as GitProvider;
    if (!Object.hasOwn(headers, provider))
      return json({ error: "Unknown provider" }, 400);
    const [delivery, event] = headers[provider];
    const deliveryId =
      req.headers.get(delivery) ??
      (provider === "gitlab" ? req.headers.get("X-Gitlab-Event-UUID") : null);
    const eventType = req.headers.get(event);
    if (!deliveryId || !eventType)
      return json({ error: "Missing delivery headers" }, 400);
    const raw = await req.text();
    if (raw.length > 5000000) return json({ error: "Body too large" }, 413);
    let p;
    try {
      p = JSON.parse(raw);
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }
    const path = p?.project?.path_with_namespace ?? p?.repository?.full_name;
    if (typeof path !== "string" || !path.includes("/"))
      return json({ error: "Missing repository" }, 400);
    const split = path.lastIndexOf("/");
    const db = adminClient();
    let q = db
      .schema("git").from("integrations")
      .select("id,project_id,projects(key)")
      .eq("provider", provider)
      .eq("repo_owner", path.slice(0, split))
      .eq("repo_name", path.slice(split + 1))
      .eq("sync_enabled", true)
      .not("webhook_secret_id", "is", null);
    const integrationId = params.get("integrationId");
    if (integrationId) q = q.eq("id", integrationId);
    const integration = checked(await q.maybeSingle());
    if (
      !integration ||
      !(await adapterFor(provider).verifyWebhook(
        req.headers,
        raw,
        await secret(db, integration.id, true),
      ))
    )
      return json({ error: "Invalid signature" }, 401);
    const { error } = await db
      .schema("git").from("git_webhook_deliveries")
      .insert({
        integration_id: integration.id,
        provider,
        delivery_id: deliveryId,
        event_type: eventType,
        status: "received",
        payload: { repository: path },
      });
    if (error?.code === "23505") return json({ duplicate: true });
    if (error) throw Error("Delivery unavailable");
    async function finish(status: string) {
      checked(
        await db
          .schema("git").from("git_webhook_deliveries")
          .update({ status, processed_at: new Date().toISOString() })
          .eq("provider", provider)
          .eq("delivery_id", deliveryId),
      );
    }
    try {
      const project = Array.isArray(integration.projects)
        ? integration.projects[0]
        : integration.projects;
      const references = items(p, provider).flatMap((item) =>
        parseAutolink(item.text, [project.key]).map((ref) => ({
          ...ref,
          item,
        })),
      );
      const numbers = [...new Set(references.map((r) => r.number))];
      if (numbers.length > 300) throw Error("Too many references");
      const nodes = numbers.length
        ? checked(
            await db
              .schema("graph").from("nodes")
              .select("id,number")
              .eq("project_id", integration.project_id)
              .in("number", numbers),
          )
        : [];
      const byNumber = new Map(nodes?.map((n) => [Number(n.number), n.id]));
      const links = new Map<string, object>();
      for (const { number, item } of references) {
        const node_id = byNumber.get(number);
        if (node_id && item.id)
          links.set(JSON.stringify([node_id, item.type, item.id]), {
            node_id,
            integration_id: integration.id,
            external_type: item.type,
            external_id: String(item.id),
            external_url: item.url?.startsWith("https://") ? item.url : null,
          });
      }
      if (links.size)
        checked(
          await db
            .schema("git").from("git_links")
            .upsert([...links.values()], {
              onConflict: "integration_id,external_type,external_id,node_id",
            }),
        );
      await finish("processed");
      return json({ links: links.size });
    } catch {
      await finish("failed");
      return json({ error: "Delivery failed" }, 500);
    }
  }),
);
