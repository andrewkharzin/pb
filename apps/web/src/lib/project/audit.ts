import type { Dependency, Finding } from "./blueprint";
import { weakSpots } from "./dependencies";

export type ProjectFile = { path: string; content?: string };

export function audit(files: ProjectFile[], deps: Dependency[], hasLockfile: boolean): Finding[] {
  const findings: Finding[] = [];
  function add(kind: Finding["kind"], severity: Finding["severity"], title: string, detail: string, evidence: Finding["evidence"]) {
    findings.push({ id: `${kind}-${findings.length}`, kind, severity, title, detail, evidence, state: "open" });
  }
  const paths = new Set(files.map(f => f.path));
  for (const { path: file, content } of files) {
    if (/(^|\/)readme(\.md)?$/i.test(file) && content !== undefined && content.trim().length < 40)
      add("debt", "info", "Короткий README", "Опишите установку и запуск.", { file });
    const source = file.match(/^(.*)\.(tsx?|jsx?|py|go|rs|php)$/);
    if (!source) continue;
    content?.split("\n").forEach((line, i) => {
      const marker = line.match(/(?:\/\/|#|\/\*|^\s*\*)\s*(TODO|FIXME|HACK|XXX)\b/i);
      if (marker) add("debt", "low", `Комментарий ${marker[1]}`, "Уточните оставшуюся работу.", { file, line: i + 1 });
      if (/\bfunc(?:tion)?\s*(?:\([^)]*\)\s*)?\w*\s*\([^)]*\)\s*\{\s*\}/.test(line))
        add("debt", "low", "Пустая функция", "Проверьте, нужна ли реализация.", { file, line: i + 1 });
    });
    const [, stem, ext] = source;
    if (/(?:\.(test|spec|d)|_test)$|(^|\/)(test_|__tests__\/)/.test(stem)) continue;
    const tests = [".test", ".spec", "_test"].map(s => `${stem}${s}.${ext}`);
    tests.push(file.replace(/[^/]+$/, "test_$&"));
    if (!tests.some(p => paths.has(p))) add("missing_test", "medium", "Нет соседнего теста", "Проверьте покрытие в других каталогах.", { file });
  }
  if (!hasLockfile && (deps.length || files.some(f => /(?:package.json|go.mod|requirements.txt)$/.test(f.path))))
    add("debt", "medium", "Нет lock-файла", "Проверьте воспроизводимость сборки.", {});
  const seen = new Set<string>();
  for (const { ecosystem, name: pkg, version, reason } of weakSpots(deps)) {
    const key = `${ecosystem}:${pkg}`;
    if (seen.has(key)) add("weak_dependency", "low", `Повторяется ${pkg}`, "Сравните объявления пакета.", { pkg, version });
    seen.add(key);
    if (reason) add(/ниже|major|outdated/i.test(reason) ? "outdated_dep" : "weak_dependency", "low", pkg, reason, { pkg, version });
  }
  return findings;
}
