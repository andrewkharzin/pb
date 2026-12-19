"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { demoBlueprint } from "@/lib/demo/blueprint";
import { useOnboarding } from "@/lib/onboarding/store";
import type { Finding } from "@/lib/project/blueprint";
import { DependencyTree } from "./dependency-tree";

const kinds = { debt: "Техдолг", vulnerability: "Уязвимость", weak_dependency: "Слабая зависимость", dead_code: "Неиспользуемый код", missing_test: "Нет теста", outdated_dep: "Устаревший пакет", insecure_config: "Конфигурация" };
const levels = { critical: "Критично", high: "Высокая", medium: "Средняя", low: "Низкая", info: "Справка" };

export function AuditClient() {
  const { plan, boardTasks, saveTasks, hydrated } = useOnboarding();
  const [level, setLevel] = useState("");
  const [kind, setKind] = useState("");
  if (!hydrated) return <p role="status">Загрузка…</p>;
  const report = plan ? plan.inspection : demoBlueprint;
  const findings = report?.findings ?? [];
  const states = Object.values(report?.reality ?? {});
  const filtered = findings.filter(f => (!level || level === f.severity) && (!kind || kind === f.kind));
  function create(f: Finding) {
    const number = Math.max(0, ...boardTasks.map(t => t.number)) + 1;
    saveTasks([...boardTasks, {
      id: `finding-${f.id}`, number, key: `${plan?.project.key ?? "NF"}-${number}`, type: "task",
      title: f.title, summary: f.detail, status: "todo", priority: f.severity === "critical" ? "urgent" : f.severity === "high" ? "high" : "medium",
      tags: ["audit", f.kind], assignee: null, comments: 0, progress: 0, position: boardTasks.length, updatedAt: "только что",
    }]);
  }
  return <div className="mt-5 space-y-4">
    <p className="text-sm text-muted-foreground">{plan?.project.name ?? "NodiFly · демо-данные"}</p>
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
      {Object.entries({ works: "Работает", broken: "Не работает", debt: "Техдолг", critical: "Критичные находки" }).map(([key, name]) =>
        <div key={key} className="rounded-xl border border-border bg-card p-4 text-xs text-muted-foreground">{name}
          <p className="mt-1 text-2xl font-medium text-foreground">{key === "critical" ? findings.filter(f => f.severity === key).length : states.filter(s => s === key).length}</p>
        </div>)}
    </div>
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section className="space-y-3">
        <div className="flex flex-wrap gap-2 text-sm">
          <select className="rounded-lg border border-border bg-surface-2 p-2" aria-label="Серьёзность" value={level} onChange={e => setLevel(e.target.value)}>
            <option value="">Все уровни</option>{Object.entries(levels).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className="rounded-lg border border-border bg-surface-2 p-2" aria-label="Тип находки" value={kind} onChange={e => setKind(e.target.value)}>
            <option value="">Все типы</option>{Object.entries(kinds).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        {!filtered.length && <p className="text-sm text-muted-foreground">{findings.length ? "Нет совпадений." : "Нет находок. В демо по идее или адресу файлы проекта не загружаются."}</p>}
        {filtered.map(f => {
          const task = boardTasks.find(t => t.id === `finding-${f.id}`);
          const { file, line, pkg, version } = f.evidence;
          return <article className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm wrap-anywhere" key={f.id}>
            <div className="flex flex-wrap gap-2"><Badge variant={f.severity === "critical" || f.severity === "high" ? "rose" : "default"}>{levels[f.severity]}</Badge><Badge>{kinds[f.kind]}</Badge>{f.nodeKey}</div>
            <h2 className="font-medium tracking-tight">{f.title}</h2>
            <p className="text-muted-foreground">{f.detail}</p>
            <p className="font-mono text-xs">{file ? `${file}${line ? `:${line}` : ""}` : pkg ? `${pkg} ${version}` : "Структура проекта"}</p>
            {task ? <Link className="text-accent-ink underline" href="/board">{task.key} на доске</Link> : <Button variant="secondary" onClick={() => create(f)}>Создать задачу</Button>}
          </article>;
        })}
      </section>
      <DependencyTree deps={report?.dependencies ?? []} />
    </div>
  </div>;
}
