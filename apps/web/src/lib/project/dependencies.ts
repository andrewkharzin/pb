import type { Dependency } from "./blueprint";

export function parsePackageJson(json: unknown): Dependency[] {
  try {
    const pkg = typeof json === "string" ? JSON.parse(json) : json;
    const sections = { dependencies: "runtime", devDependencies: "dev", peerDependencies: "peer" } as const;
    return Object.entries(sections).flatMap(([key, scope]) =>
      Object.entries(pkg?.[key] ?? {}).flatMap(([name, version]): Dependency[] =>
        typeof version === "string" ? [{ id: `npm:${scope}:${name}`, name, version, ecosystem: "npm", scope }] : []));
  } catch { return []; }
}

export function parseRequirementsTxt(text: string): Dependency[] {
  return text.split(/\r?\n/).flatMap((line, i) => {
    const match = line.split(/[;#]/)[0].trim().match(/^([\w.-]+)(?:\[.*?\])?\s*([<>=!~].*)?$/);
    if (!match) return [];
    const name = match[1].toLowerCase().replace(/[-_.]+/g, "-");
    return [{ id: `pip:${name}:${i}`, name, version: match[2] || "*", ecosystem: "pip", scope: "runtime" }];
  });
}

export function parseGoMod(text: string): Dependency[] {
  let block = false;
  return text.split(/\r?\n/).flatMap((raw, i) => {
    const line = raw.split("//")[0].trim();
    if (/^require\s*\($/.test(line)) block = true;
    if (line === ")") block = false;
    const match = line.match(block ? /^(\S+)\s+(v\S+)$/ : /^require\s+(\S+)\s+(v\S+)$/);
    return match ? [{ id: `go:${i}`, name: match[1], version: match[2], ecosystem: "go", scope: "runtime" }] : [];
  });
}

const baseline = new Map([["react", 19], ["next", 15], ["typescript", 5], ["eslint", 9], ["express", 5]] as const);

export function weakSpots(deps: Dependency[]): Dependency[] {
  return deps.map(dep => {
    const { name, version, ecosystem } = dep;
    const major = Number(version.match(/^[~^v]?(\d+)/)?.[1]);
    const target = ecosystem === "npm" ? (baseline as ReadonlyMap<string, number>).get(name) : undefined;
    let reason = dep.reason;
    if (ecosystem === "npm" && ["request", "node-sass", "moment"].includes(name)) reason = "Разработка остановлена или ограничена поддержкой";
    else if (target && major < target) reason = `Версия ниже ориентира ${target}.x`;
    else if (/^(\*|latest|x|)$/.test(version) || (ecosystem === "pip" && !version.startsWith("=="))) reason = "Версия не закреплена";
    else if (ecosystem === "npm" && /^\d+\.\d+\.\d+$/.test(version) && !dep.parentId) reason = "Точная версия: обновления вручную";
    return reason ? { ...dep, weak: true, reason } : dep;
  });
}

export function dependencies(files: { path: string; content?: string }[]) {
  return weakSpots(files.flatMap(({ path, content = "" }) => {
    const name = path.split("/").pop();
    const deps = name === "package.json" ? parsePackageJson(content) : name === "requirements.txt" ? parseRequirementsTxt(content) : name === "go.mod" ? parseGoMod(content) : [];
    return deps.map(dep => ({ ...dep, id: `${path}:${dep.id}` }));
  }));
}
