export type GitProvider = "github" | "gitlab" | "gitea" | "bitbucket";
export type RepoRef = {
  provider: GitProvider;
  owner: string;
  name: string;
  token: string;
  baseUrl?: string;
};
export type RepoSnapshot = {
  defaultBranch: string;
  languages: Record<string, number>;
  tree: string[];
  issues: {
    number: number;
    title: string;
    body?: string;
    state: string;
    url?: string;
    labels?: string[];
  }[];
  pulls: {
    number: number;
    title: string;
    state: string;
    url?: string;
    branch?: string;
    merged?: boolean;
  }[];
  commits: { sha: string; message: string; url?: string; author?: string }[];
  branches: string[];
  releases: { tag: string; name?: string; url?: string }[];
};
export interface GitAdapter {
  getSnapshot(ref: RepoRef, branch?: string): Promise<RepoSnapshot>;
  verifyWebhook(
    headers: Headers,
    rawBody: string,
    secret: string,
  ): Promise<boolean>;
}
export function parseAutolink(text: string, projectKeys: string[]) {
  const result: { key: string; number: number }[] = [];
  for (const [, key, digits] of text.matchAll(
    /\b([A-Z][A-Z0-9]{1,9})-(\d+)\b/g,
  )) {
    const number = Number(digits);
    if (projectKeys.includes(key) && Number.isSafeInteger(number) && number > 0)
      result.push({ key, number });
  }
  return result;
}
const encoder = new TextEncoder();
async function verify(
  provider: GitProvider,
  h: Headers,
  body: string,
  secret: string,
) {
  if (!secret) return false;
  if (provider === "gitlab") {
    const digest = (s: string) =>
      crypto.subtle.digest("SHA-256", encoder.encode(s));
    const [a, b] = await Promise.all([
      digest(secret),
      digest(h.get("X-Gitlab-Token") ?? ""),
    ]);
    const bytes = new Uint8Array(b);
    return (
      new Uint8Array(a).reduce((diff, v, i) => diff | (v ^ bytes[i]), 0) === 0
    );
  }
  const gitea = provider === "gitea";
  const sig =
    h.get(
      gitea
        ? "X-Gitea-Signature"
        : provider === "github"
          ? "X-Hub-Signature-256"
          : "X-Hub-Signature",
    ) ?? "";
  if (!gitea && !sig.startsWith("sha256=")) return false;
  const hex = gitea ? sig : sig.slice(7);
  if (!/^[a-f\d]{64}$/i.test(hex)) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify(
    "HMAC",
    key,
    Uint8Array.from(hex.match(/../g)!, (x) => parseInt(x, 16)),
    encoder.encode(body),
  );
}
const enc = encodeURIComponent;
async function snapshot(ref: RepoRef, branch?: string): Promise<RepoSnapshot> {
  const { provider, owner, name, token } = ref;
  const gl = provider === "gitlab",
    bb = provider === "bitbucket",
    ga = provider === "gitea";
  const path = `${enc(owner)}/${enc(name)}`;
  const root = gl
    ? `https://gitlab.com/api/v4/projects/${enc(owner + "/" + name)}`
    : bb
      ? `https://api.bitbucket.org/2.0/repositories/${path}`
      : ga
        ? `${ref.baseUrl?.replace(/\/$/, "")}/api/v1/repos/${path}`
        : `https://api.github.com/repos/${path}`;
  if (new URL(root).protocol !== "https:" || !token)
    throw Error("Invalid repository configuration");
  const headers = new Headers({
    "User-Agent": "NodiFly",
    Accept: "application/json",
  });
  if (gl && !token.startsWith("Bearer ")) headers.set("PRIVATE-TOKEN", token);
  else
    headers.set(
      "Authorization",
      ga
        ? `token ${token}`
        : bb && token.startsWith("Basic ")
          ? token
          : `Bearer ${token.replace(/^Bearer /, "")}`,
    );
  async function get(suffix: string, optional = false) {
    const res = await fetch(root + suffix, {
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (optional && [404, 410].includes(res.status)) return [];
    if (!res.ok) throw Error(`Git HTTP ${res.status}`);
    return res.json();
  }
  const repo = await get("");
  const defaultBranch = repo.default_branch ?? repo.mainbranch?.name ?? "main";
  const rev = enc(branch || defaultBranch);
  // Ограниченный снимок для синхронного импорта. Не следуем внешним next URL с токеном.
  async function list(
    suffix: string,
    optional = false,
  ): Promise<Record<string, any>[]> {
    const size = bb ? "pagelen" : ga ? "limit" : "per_page";
    const data = await get(
      `${suffix}${suffix.includes("?") ? "&" : "?"}${size}=50`,
      optional,
    );
    const rows = Array.isArray(data) ? data : (data.values ?? data.tree);
    if (!Array.isArray(rows)) throw Error("Invalid Git response");
    return rows.slice(0, 1000);
  }
  const [languages, tree, issues, pulls, commits, branches, releases] =
    await Promise.all([
      bb ? (repo.language ? { [repo.language]: 1 } : {}) : get("/languages"),
      list(
        gl
          ? `/repository/tree?recursive=true&ref=${rev}`
          : bb
            ? `/src/${rev}/?max_depth=3`
            : `/git/trees/${rev}?recursive=1`,
      ),
      list(bb ? "/issues" : "/issues?state=all", true),
      list(
        gl
          ? "/merge_requests?state=all"
          : bb
            ? "/pullrequests?state=OPEN&state=MERGED&state=DECLINED"
            : "/pulls?state=all",
      ),
      list(
        gl
          ? `/repository/commits?ref_name=${rev}`
          : bb
            ? `/commits/${rev}`
            : `/commits?sha=${rev}`,
      ),
      list(gl ? "/repository/branches" : bb ? "/refs/branches" : "/branches"),
      list(bb ? "/refs/tags" : "/releases", true),
    ]);
  const url = (r: Record<string, any>) =>
    r.html_url ?? r.web_url ?? r.links?.html?.href ?? r._links?.self;
  const ticket = (r: Record<string, any>) => ({
    number: r.iid ?? r.number ?? r.id,
    title: r.title,
    state: r.state.toLowerCase(),
    url: url(r),
  });
  return {
    defaultBranch,
    languages,
    tree: tree.map((t) => t.path),
    branches: branches.map((b) => b.name),
    issues: issues
      .filter((i) => !i.pull_request)
      .map((i) => ({
        ...ticket(i),
        body: i.body ?? i.description ?? i.content?.raw,
        labels: i.labels?.map((l: string | { name: string }) =>
          typeof l === "string" ? l : l.name,
        ),
      })),
    pulls: pulls.map((p) => ({
      ...ticket(p),
      branch: p.source_branch ?? p.head?.ref ?? p.source?.branch?.name,
      merged: Boolean(
        p.merged || p.merged_at || p.state.toLowerCase() === "merged",
      ),
    })),
    commits: commits.map((c) => ({
      sha: c.sha ?? c.hash ?? c.id,
      message: c.commit?.message ?? c.message,
      url: url(c),
      author: c.author_name ?? c.commit?.author?.name ?? c.author?.raw,
    })),
    releases: releases.map((r) => ({
      tag: r.tag_name ?? r.name,
      name: r.name,
      url: url(r),
    })),
  };
}
export function adapterFor(provider: GitProvider): GitAdapter {
  if (!["github", "gitlab", "gitea", "bitbucket"].includes(provider))
    throw Error("Invalid provider");
  return {
    getSnapshot: (ref, branch) => snapshot({ ...ref, provider }, branch),
    verifyWebhook: (h, b, s) => verify(provider, h, b, s),
  };
}
