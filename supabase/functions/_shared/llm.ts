export type LlmConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
  embedModel?: string;
};
export function llmFromEnv(): LlmConfig {
  function required(key: string) {
    const value = Deno.env.get(key);
    if (!value) throw Error(`Missing ${key}`);
    return value;
  }
  return {
    baseUrl: required("LLM_BASE_URL"),
    apiKey: required("LLM_API_KEY"),
    model: required("LLM_MODEL"),
    embedModel: required("LLM_EMBED_MODEL"),
  };
}
async function post(cfg: LlmConfig, path: string, body: object) {
  const res = await fetch(`${cfg.baseUrl.replace(/\/$/, "")}/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      "Content-Type": "application/json",
    },
    redirect: "error",
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw Error(`LLM HTTP ${res.status}`);
  return res.json();
}
export async function chat(
  cfg: LlmConfig,
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  opts: {
    json?: boolean;
    schema?: object;
    temperature?: number;
    maxTokens?: number;
  } = {},
): Promise<{
  text: string;
  json?: unknown;
  usage: { promptTokens: number; completionTokens: number };
  model: string;
}> {
  const response_format = opts.schema
    ? {
        type: "json_schema",
        json_schema: { name: "actions", schema: opts.schema, strict: true },
      }
    : opts.json
      ? { type: "json_object" }
      : undefined;
  const result = await post(cfg, "chat/completions", {
    model: cfg.model,
    messages,
    response_format,
    temperature: opts.temperature,
    max_tokens: opts.maxTokens,
  });
  const choice = result.choices?.[0],
    text = choice?.message?.content;
  if (
    typeof text !== "string" ||
    choice.message.refusal ||
    choice.finish_reason === "length"
  )
    throw Error("Incomplete response");
  return {
    text,
    json: response_format ? JSON.parse(text) : undefined,
    usage: {
      promptTokens: result.usage?.prompt_tokens ?? 0,
      completionTokens: result.usage?.completion_tokens ?? 0,
    },
    model: result.model ?? cfg.model,
  };
}
export async function embedWithUsage(
  cfg: LlmConfig,
  inputs: string[],
  model = cfg.embedModel,
) {
  if (!model) throw Error("Missing embedding model");
  const result = await post(cfg, "embeddings", { model, input: inputs });
  const rows: { index: number; embedding: number[] }[] = result.data;
  if (!Array.isArray(rows) || rows.length !== inputs.length)
    throw Error("Missing vectors");
  rows.sort((a, b) => a.index - b.index);
  const vectors = rows.map(({ index, embedding: v }, i) => {
    if (
      index !== i ||
      !Array.isArray(v) ||
      !v.length ||
      v.length !== rows[0].embedding.length ||
      !v.every(Number.isFinite)
    )
      throw Error("Invalid embedding");
    return v;
  });
  return {
    vectors,
    tokens: result.usage?.prompt_tokens ?? result.usage?.total_tokens ?? 0,
  };
}
export async function embed(
  cfg: LlmConfig,
  inputs: string[],
  model?: string,
): Promise<number[][]> {
  return (await embedWithUsage(cfg, inputs, model)).vectors;
}
export function estimateCost(
  model: string,
  tokensIn: number,
  tokensOut: number,
) {
  const prices: Record<string, [number, number]> = {
    "gpt-4o-mini": [0.15, 0.6],
    "gpt-4o": [2.5, 10],
    "text-embedding-3-small": [0.02, 0],
    "text-embedding-3-large": [0.13, 0],
  };
  const [input, output] = prices[model.replace(/-\d{4}-\d{2}-\d{2}$/, "")] ?? [
    1, 3,
  ];
  return (tokensIn * input + tokensOut * output) / 1e6;
}
