import type { RepoProfile } from "@/lib/onboarding/plan";

export type RepoHost = "github" | "gitlab" | "gitea" | "unknown";
export type RepoSource = { host: RepoHost; owner: string; name: string; url: string };
export type AreaKind = "frontend" | "backend" | "data" | "infra" | "mobile" | "docs" | "tests";
export type RepoArea = {
  kind: AreaKind;
  label: string;
  summary: string;
  modules: string[];
  confidence: number;
};
export type RepoAnalysis = {
  source: RepoSource;
  areas: RepoArea[];
  stack: string[];
  summary: string;
};

export function parseRepoUrl(input: string): RepoSource | null {
  const raw = input.trim().split(/[?#]/, 1)[0].replace(/\/+$/, "");
  const path = raw.replace(/^(?:https?:\/\/|ssh:\/\/(?:git@)?|git@([^/:]+):)/i,
    (_, sshHost) => sshHost ? `${sshHost}/` : "");
  const parts = path.split("/");
  if (parts.length === 2 && path === raw && !parts[0].includes(".")) parts.unshift("github.com");
  if (parts.length !== 3) return null;
  const hostname = parts[0].toLowerCase();
  if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(hostname)) return null;
  const owner = parts[1];
  const name = parts[2].replace(/\.git$/i, "");
  if (![owner, name].every((part) => /^[\w.-]+$/.test(part) && /[a-z0-9]/i.test(part))) return null;
  const host = hostname.split(".").find((part) =>
    part === "github" || part === "gitlab" || part === "gitea");
  return { host: host ?? "unknown", owner, name, url: `https://${hostname}/${owner}/${name}` };
}

const catalog: (Omit<RepoArea, "confidence"> & { signals: string[]; stack: string[] })[] = [
  {
    kind: "frontend", label: "Фронтенд", summary: "Показывает страницы и обрабатывает действия пользователей.",
    signals: ["web", "front", "client", "ui", "next", "react", "vue", "landing", "site", "dashboard", "admin"],
    modules: ["pages", "components", "forms", "styles", "hooks", "navigation"], stack: ["Next.js", "React", "Tailwind"],
  },
  {
    kind: "backend", label: "Бэкенд", summary: "Принимает запросы и применяет правила проекта.",
    signals: ["api", "server", "back", "service", "nest", "fastapi", "django", "gin", "go"],
    modules: ["api", "auth", "routes", "services", "jobs", "middleware"], stack: ["Node.js", "REST"],
  },
  {
    kind: "data", label: "Данные", summary: "Хранит записи и управляет изменениями базы данных.",
    signals: ["db", "data", "schema", "migrat", "prisma", "postgres", "sql", "worker"],
    modules: ["schema", "migrations", "models", "seeds", "queries", "indexes"], stack: ["Postgres", "Prisma"],
  },
  {
    kind: "infra", label: "Инфраструктура", summary: "Собирает приложение и запускает его на сервере.",
    signals: ["infra", "devops", "ci", "docker", "k8s", "terraform", "deploy", "ops"],
    modules: ["docker", "ci", "deploy", "scripts", "monitoring", "config"], stack: ["Docker", "CI"],
  },
  {
    kind: "mobile", label: "Мобильное приложение", summary: "Объединяет экраны и функции приложения для телефонов.",
    signals: ["mobile", "ios", "android", "app", "rn", "react-native", "flutter"],
    modules: ["screens", "ios", "android", "push", "assets", "storage"], stack: ["React Native"],
  },
  {
    kind: "docs", label: "Документация", summary: "Объясняет, как запустить проект и работать с ним.",
    signals: ["docs", "wiki", "adr", "readme"],
    modules: ["README", "guides", "examples", "adr", "wiki", "changelog"], stack: [],
  },
  {
    kind: "tests", label: "Тесты", summary: "Проверяют, что после изменений основные сценарии работают.",
    signals: ["test", "spec", "e2e", "qa"],
    modules: ["unit", "e2e", "fixtures", "integration", "mocks", "reports"], stack: ["Playwright"],
  },
];

function stableHash(text: string) {
  let hash = 0;
  for (const char of text) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return hash;
}

export function analyzeRepo(source: RepoSource): RepoAnalysis {
  const name = source.name.toLowerCase();
  const matches = catalog.map((area) => ({
    ...area, count: area.signals.filter((signal) => name.includes(signal)).length,
  }));
  const strongest = matches.reduce((a, b) => b.count > a.count ? b : a);
  const full = !strongest.count || /mono|platform|core|saas|workspace/.test(name);
  const selected = matches.filter(({ kind, count }) => count || kind === "frontend" || kind === "backend" ||
    (full && (kind === "data" || kind === "infra")));
  const areas = selected.map(({ kind, label, summary, count, modules }) => ({
    kind, label, summary,
    modules: modules.slice(0, 3 + stableHash(name + kind) % 4),
    confidence: Math.min(92, 58 + 7 * count + stableHash(name) % 9),
  }));
  const project = full ? "fullstack-проект" : {
    frontend: "фронтенд-проект", backend: "бэкенд-проект", mobile: "мобильный проект",
    data: "проект для работы с данными", infra: "инфраструктурный проект",
    docs: "проект с документацией", tests: "проект для тестирования",
  }[strongest.kind];
  return {
    source, areas, stack: [...new Set(selected.flatMap(({ stack }) => stack))],
    summary: `Похоже, это ${project}: нашли ${areas.length} ${areas.length < 5 ? "области" : "областей"}.`,
  };
}

export function repoProfile(source: RepoSource, analysis: RepoAnalysis): RepoProfile {
  const letters = source.name.replace(/[^a-z]/gi, "").toUpperCase();
  return {
    key: letters.length >= 3 ? letters.slice(0, 5) : (letters + "REP").slice(0, 3),
    name: source.name.split(/[._-]+/).filter(Boolean).map((word) => word[0].toUpperCase() + word.slice(1)).join(" "),
    idea: source.url,
    description: analysis.summary,
    areas: analysis.areas.map(({ kind, label, summary }) => ({ kind, label, summary })),
    dispatchers: ["blockers", "context", "release"],
  };
}
