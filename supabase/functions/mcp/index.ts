// ============================================================
// NodiFly MCP server — Model Context Protocol over Streamable HTTP.
//
// Purpose: make NodiFly a "source of truth" for external AI clients
// (Claude, Cursor, …). An assistant calls these tools to read the task
// graph directly.
//
// Security model:
//   - Read-only. No tool writes anything.
//   - Every request runs with the CALLER's JWT (Authorization: Bearer …),
//     so Postgres RLS decides what rows are visible. We never use
//     service_role here, and we never bypass RLS.
//   - Project scope is resolved from the caller's accessible projects,
//     so a stray project id cannot leak cross-tenant data (RLS filters).
//
// Protocol: JSON-RPC 2.0. Methods: initialize, notifications/initialized,
// ping, tools/list, tools/call. Accepts single or batched requests.
// ============================================================

import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVER_NAME = "nodifly-mcp";
const SERVER_VERSION = "0.1.0";
const PROTOCOL_VERSION = "2024-11-05";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type, x-client-info, apikey, mcp-protocol-version",
};

type Json = Record<string, unknown>;
type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Json };

// ------------------------------------------------------------
// Tool schemas (JSON Schema, hand-written — no extra deps)
// ------------------------------------------------------------
const TASK_TYPES = ["task", "bug", "epic", "story"];

const tools = [
  {
    name: "list_projects",
    description:
      "Список проектов, доступных этому пользователю (через RLS). Возвращает id, ключ и название.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "project_summary",
    description:
      "Сводка по проекту: сколько задач в каждом статусе, сколько заблокировано, последние AI-прогоны и git-ссылки.",
    inputSchema: {
      type: "object",
      properties: { projectId: { type: "string", description: "uuid проекта (необязательно, если он один)" } },
      additionalProperties: false,
    },
  },
  {
    name: "list_tasks",
    description: "Задачи проекта (task/bug/epic/story) с ключом, названием, статусом, приоритетом и прогрессом.",
    inputSchema: {
      type: "object",
      properties: {
        projectId: { type: "string" },
        status: { type: "string", enum: ["backlog", "todo", "in_progress", "review", "done"] },
        limit: { type: "integer", minimum: 1, maximum: 200, default: 50 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_task",
    description: "Одна задача по ключу (например NF-24): детали, её блокеры и связи.",
    inputSchema: {
      type: "object",
      properties: { key: { type: "string", description: "Ключ задачи вида NF-24" } },
      required: ["key"],
      additionalProperties: false,
    },
  },
  {
    name: "get_subgraph",
    description: "Подграф вокруг узла: соседи до заданной глубины (1..5). Узел задаётся nodeId или ключом задачи.",
    inputSchema: {
      type: "object",
      properties: {
        nodeId: { type: "string" },
        key: { type: "string" },
        depth: { type: "integer", minimum: 1, maximum: 5, default: 2 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "list_blocked",
    description: "Заблокированные задачи: у которых есть открытый (не done) блокер. Показывает цель и блокеры.",
    inputSchema: {
      type: "object",
      properties: { projectId: { type: "string" } },
      additionalProperties: false,
    },
  },
] as const;

// ------------------------------------------------------------
// Supabase client bound to the caller's JWT (RLS applies)
// ------------------------------------------------------------
function clientFor(jwt: string): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function bearer(req: Request): string | null {
  const header = req.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

async function resolveProjectId(supabase: SupabaseClient, arg?: unknown): Promise<string> {
  if (typeof arg === "string" && arg.length) return arg;
  const { data, error } = await supabase.schema("workspace").from("projects").select("id").is("deleted_at", null).limit(2);
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("Нет доступных проектов.");
  if (data.length > 1) throw new Error("Несколько проектов — укажите projectId (см. list_projects).");
  return data[0].id as string;
}

// ------------------------------------------------------------
// Tool handlers — read-only, RLS-scoped
// ------------------------------------------------------------
async function callTool(supabase: SupabaseClient, name: string, args: Json): Promise<unknown> {
  switch (name) {
    case "list_projects": {
      const { data, error } = await supabase
        .schema("workspace").from("projects")
        .select("id, key, name, description")
        .is("deleted_at", null)
        .order("created_at", { ascending: true });
      if (error) throw new Error(error.message);
      return data ?? [];
    }

    case "project_summary": {
      const projectId = await resolveProjectId(supabase, args.projectId);
      const { data: tasks, error } = await supabase
        .schema("graph").from("nodes")
        .select("id, status")
        .eq("project_id", projectId)
        .in("type", TASK_TYPES)
        .is("deleted_at", null);
      if (error) throw new Error(error.message);

      const byStatus: Record<string, number> = {};
      for (const task of tasks ?? []) {
        const key = (task.status as string) ?? "unknown";
        byStatus[key] = (byStatus[key] ?? 0) + 1;
      }

      const { data: blocked } = await supabase
        .schema("graph").from("edges")
        .select("target_id, nodes!edges_target_id_fkey(status)")
        .eq("relation", "blocks")
        .not("nodes.status", "eq", "done");

      const { data: runs } = await supabase
        .schema("ai").from("ai_runs")
        .select("kind, model, status, started_at")
        .eq("project_id", projectId)
        .order("started_at", { ascending: false })
        .limit(5);

      return {
        projectId,
        totalTasks: tasks?.length ?? 0,
        byStatus,
        blockedTasks: blocked?.length ?? 0,
        recentRuns: runs ?? [],
      };
    }

    case "list_tasks": {
      const projectId = await resolveProjectId(supabase, args.projectId);
      const limit = Math.min(200, Math.max(1, Number(args.limit) || 50));
      let query = supabase
        .schema("graph").from("nodes")
        .select("id, number, type, title, status, priority, metadata")
        .eq("project_id", projectId)
        .in("type", TASK_TYPES)
        .is("deleted_at", null)
        .order("number", { ascending: true })
        .limit(limit);
      if (typeof args.status === "string") query = query.eq("status", args.status);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return data ?? [];
    }

    case "get_task": {
      const key = String(args.key ?? "");
      const match = /^([A-Z][A-Z0-9]{1,9})-(\d+)$/.exec(key);
      if (!match) throw new Error("Ожидается ключ вида NF-24.");
      const [, projectKey, number] = match;
      const { data, error } = await supabase
        .schema("graph").from("nodes")
        .select("id, number, type, title, content, status, priority, created_at, updated_at, projects!inner(key)")
        .eq("projects.key", projectKey)
        .eq("number", Number(number))
        .is("deleted_at", null)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return { found: false, key };

      const { data: blockers } = await supabase.rpc("get_node_blockers", { p_node_id: data.id });
      const { data: edges } = await supabase
        .schema("graph").from("edges")
        .select("relation, source_id, target_id")
        .or(`source_id.eq.${data.id},target_id.eq.${data.id}`);
      return { found: true, task: data, blockers: blockers ?? [], edges: edges ?? [] };
    }

    case "get_subgraph": {
      let nodeId = typeof args.nodeId === "string" ? args.nodeId : "";
      if (!nodeId && typeof args.key === "string") {
        const resolved = (await callTool(supabase, "get_task", { key: args.key })) as
          | { found: boolean; task?: { id: string } };
        if (!resolved.found || !resolved.task) throw new Error("Задача не найдена.");
        nodeId = resolved.task.id;
      }
      if (!nodeId) throw new Error("Нужен nodeId или key.");
      const depth = Math.min(5, Math.max(1, Number(args.depth) || 2));
      const { data, error } = await supabase.rpc("get_node_subgraph", { p_node_id: nodeId, p_depth: depth });
      if (error) throw new Error(error.message);
      return data ?? [];
    }

    case "list_blocked": {
      const projectId = await resolveProjectId(supabase, args.projectId);
      const { data: edges, error } = await supabase
        .schema("graph").from("edges")
        .select("source_id, target_id, source:nodes!edges_source_id_fkey(number, title, status, project_id, projects!inner(key)), target:nodes!edges_target_id_fkey(number, title, status, project_id, projects!inner(key))")
        .eq("relation", "blocks");
      if (error) throw new Error(error.message);
      const rows = (edges ?? []).filter((edge) => {
        const source = edge.source as unknown as { status: string; project_id: string } | null;
        const target = edge.target as unknown as { status: string; project_id: string } | null;
        return source?.project_id === projectId && source.status !== "done" && target;
      });
      return rows.map((edge) => ({
        blocked: edge.target,
        by: edge.source,
      }));
    }

    default:
      throw new Error(`Неизвестный инструмент: ${name}`);
  }
}

// ------------------------------------------------------------
// JSON-RPC dispatch
// ------------------------------------------------------------
async function handle(supabase: SupabaseClient, rpc: Rpc): Promise<Json | null> {
  const { id, method, params = {} } = rpc;

  // Notifications carry no id and expect no response.
  if (method.startsWith("notifications/")) return null;

  switch (method) {
    case "initialize":
      return result(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
      });

    case "ping":
      return result(id, {});

    case "tools/list":
      return result(id, { tools });

    case "tools/call": {
      const name = String((params as Json).name ?? "");
      const args = ((params as Json).arguments as Json) ?? {};
      try {
        const data = await callTool(supabase, name, args);
        return result(id, { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return result(id, { content: [{ type: "text", text: `Ошибка: ${message}` }], isError: true });
      }
    }

    default:
      return error(id, -32601, `Метод не поддерживается: ${method}`);
  }
}

function result(id: Rpc["id"], value: unknown): Json {
  return { jsonrpc: "2.0", id: id ?? null, result: value };
}
function error(id: Rpc["id"], code: number, message: string): Json {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

// ------------------------------------------------------------
// HTTP entrypoint
// ------------------------------------------------------------
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method === "GET") {
    // Streamable HTTP clients may probe; return server metadata.
    return Response.json(
      { name: SERVER_NAME, version: SERVER_VERSION, protocolVersion: PROTOCOL_VERSION, tools: tools.map((t) => t.name) },
      { headers: CORS },
    );
  }
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers: CORS });

  const jwt = bearer(req);
  if (!jwt) {
    return Response.json(error(null, -32001, "Требуется Authorization: Bearer <JWT>."), { status: 401, headers: CORS });
  }

  let payload: Rpc | Rpc[];
  try {
    payload = await req.json();
  } catch {
    return Response.json(error(null, -32700, "Некорректный JSON."), { status: 400, headers: CORS });
  }

  const supabase = clientFor(jwt);
  if (Array.isArray(payload)) {
    const responses = (await Promise.all(payload.map((rpc) => handle(supabase, rpc)))).filter(Boolean);
    return Response.json(responses, { headers: CORS });
  }

  const response = await handle(supabase, payload);
  if (response === null) return new Response(null, { status: 202, headers: CORS });
  return Response.json(response, { headers: CORS });
});
