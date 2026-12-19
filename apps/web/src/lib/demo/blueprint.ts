import { getDispatcherCatalog } from "@/lib/onboarding/plan";
import type { Blueprint, Dependency, Finding } from "@/lib/project/blueprint";
import { demoColumns, demoEdges, demoNodes, demoProject } from "./data";

const pkg = (name: string, version: string, parentId?: string, reason?: string, scope: Dependency["scope"] = "runtime"): Dependency =>
  ({ name, id: name, version, ecosystem: "npm", parentId, reason, weak: !!reason, scope });

const findings: Finding[] = [
  { id: "move", nodeKey: "NF-42", state: "open", severity: "critical", kind: "debt", title: "Теряется перенос карточки", detail: "При одновременном переносе второй ответ затирает первый.", evidence: { file: "board/move.ts", line: 48 } },
  { id: "sync", nodeKey: "NF-27", state: "open", severity: "high", kind: "missing_test", title: "Webhook создаёт дубликаты", detail: "Добавить тест повторной доставки события.", evidence: { file: "git/webhook.ts", line: 21 } },
  { id: "date", nodeKey: "NF-33", state: "open", severity: "medium", kind: "weak_dependency", title: "Заменить moment", detail: "Перевести метки времени на Intl.", evidence: { pkg: "moment", version: "2.30.1" } },
  { id: "css", nodeKey: "NF-31", state: "open", severity: "medium", kind: "outdated_dep", title: "Обновить сборку стилей", detail: "Перенести шаблоны портфолио на Sass.", evidence: { pkg: "node-sass", version: "7.0.3" } },
  { id: "theme", nodeKey: "NF-31", state: "open", severity: "low", kind: "dead_code", title: "Удалить старый шаблон", detail: "Тема больше не доступна в настройках.", evidence: { file: "portfolio/legacy.tsx" } },
  { id: "notes", nodeKey: "NF-33", state: "open", severity: "info", kind: "debt", title: "Описать переподключение", detail: "Уточнить поведение после потери связи.", evidence: { file: "realtime/README.md", line: 12 } },
];

export const demoBlueprint: Blueprint & { columns: typeof demoColumns } = {
  source: "repo", project: demoProject, tasks: demoNodes, edges: demoEdges, columns: demoColumns,
  dispatchers: getDispatcherCatalog(), findings,
  dependencies: [pkg("next", "15.5.0"), pkg("postcss", "8.4.31", "next"), pkg("react", "19.1.0"),
    pkg("@supabase/supabase-js", "2.50.0"), pkg("@supabase/realtime-js", "2.11.0", "@supabase/supabase-js"),
    pkg("ws", "8.18.0", "@supabase/realtime-js"), pkg("lucide-react", "0.510.0"),
    pkg("moment", "2.30.1", undefined, "Только поддержка"), pkg("node-sass", "7.0.3", undefined, "Поддержка прекращена", "dev"),
    pkg("typescript", "5.8.3", undefined, undefined, "dev")],
  reality: Object.fromEntries(demoNodes.map(({ key }) => [key, ["NF-42", "NF-27"].includes(key) ? "broken" : ["NF-33", "NF-31"].includes(key) ? "debt" : "works"])),
};
