import {
  checked,
  endpoint,
  json,
  run,
  userClient,
} from "../_shared/supabase.ts";
import { embedWithUsage, llmFromEnv } from "../_shared/llm.ts";
Deno.serve((req) =>
  endpoint(req, async () => {
    const user = userClient(req);
    const { projectId, limit = 32 } = await req.json().catch(() => ({}));
    if (!projectId || !Number.isInteger(limit) || limit < 1 || limit > 128)
      return json({ error: "Expected projectId and limit 1..128" }, 400);
    const cfg = llmFromEnv();
    return run(
      user,
      {
        projectId,
        kind: "embed_nodes",
        model: cfg.embedModel!,
        input: { limit },
      },
      async (db, _id, usage) => {
        const nodes =
          checked(
            await user
              .schema("graph").from("nodes")
              .select("id,title,content,updated_at")
              .eq("project_id", projectId)
              .is("embedding", null)
              .order("id")
              .limit(limit),
          ) ?? [];
        let processed = 0;
        for (let i = 0; i < nodes.length; i += 16) {
          const batch = nodes.slice(i, i + 16);
          const { vectors, tokens } = await embedWithUsage(
            cfg,
            batch.map((n) => `${n.title}\n${n.content ?? ""}`.slice(0, 6000)),
          );
          usage.input += tokens;
          if (vectors[0].length !== 1536)
            throw Error("Expected 1536 dimensions");
          const results = await Promise.all(
            batch.map((n, j) =>
              db
                .schema("graph").from("nodes")
                .update({ embedding: JSON.stringify(vectors[j]) })
                .eq("project_id", projectId)
                .eq("id", n.id)
                .eq("updated_at", n.updated_at)
                .is("embedding", null)
                .select("id"),
            ),
          );
          for (const result of results)
            processed += checked(result)?.length ?? 0;
        }
        return { processed };
      },
    );
  }),
);
