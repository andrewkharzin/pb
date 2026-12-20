import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { estimateCost } from "./llm.ts";
export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: cors });
}
function env(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw Error(`Missing ${name}`);
  return value;
}
const auth = { persistSession: false, autoRefreshToken: false };
export function adminClient() {
  return createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth,
  });
}
export function userClient(req: Request) {
  const Authorization = req.headers.get("Authorization") ?? "";
  if (!/^Bearer \S+$/i.test(Authorization))
    throw json({ error: "JWT required" }, 401);
  return createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
    auth,
    global: { headers: { Authorization } },
  });
}
export type Client = ReturnType<typeof adminClient>;
export function checked<T>({ data, error }: { data: T; error: unknown }) {
  if (error) throw Error("Database request failed");
  return data;
}
export async function secret(
  db: Client,
  id: string,
  hook: boolean,
): Promise<string> {
  const value = checked(
    await db.rpc("integration_secret", { p_id: id, p_hook: hook }),
  );
  if (!value) throw Error("Secret unavailable");
  return value;
}
export async function endpoint(req: Request, handle: () => Promise<Response>) {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "POST required" }, 405);
  try {
    return await handle();
  } catch (e) {
    return e instanceof Response ? e : json({ error: "Request failed" }, 500);
  }
}
type Run = { projectId: string; kind: string; model: string; input: object };
export async function run(
  user: Client,
  params: Run,
  work: (
    db: Client,
    id: string,
    usage: { input: number; output: number; model: string },
  ) => Promise<object>,
) {
  const { projectId, kind, model, input } = params;
  if (
    !projectId ||
    !checked(await user.rpc("agent_can_write", { p_project: projectId }))
  )
    throw json({ error: "Forbidden" }, 403);
  const actor = (await user.auth.getUser()).data.user;
  if (!actor) throw json({ error: "JWT required" }, 401);
  const db = adminClient();
  const { id } = checked(
    await db
      .schema("ai").from("ai_runs")
      .insert({
        project_id: projectId,
        kind,
        model,
        input_context: input,
        started_by: actor.id,
        status: "running",
        started_at: new Date().toISOString(),
      })
      .select("id")
      .single(),
  )!;
  const usage = { input: 0, output: 0, model };
  async function finish(status: string, output: object, error?: string) {
    checked(
      await db
        .schema("ai").from("ai_runs")
        .update({
          status,
          output,
          error,
          model: usage.model,
          tokens_in: usage.input,
          tokens_out: usage.output,
          cost_usd: estimateCost(usage.model, usage.input, usage.output),
          finished_at: new Date().toISOString(),
        })
        .eq("id", id),
    );
  }
  try {
    const output = await work(db, id, usage);
    await finish("succeeded", output);
    return json({ runId: id, ...output });
  } catch (e) {
    const message =
      e instanceof Error && /^(Git|LLM) HTTP \d{3}$/.test(e.message)
        ? e.message
        : "Processing failed";
    await finish("failed", {}, message);
    return json({ runId: id, error: message }, 502);
  }
}
