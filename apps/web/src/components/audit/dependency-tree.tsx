"use client";

import { Badge } from "@/components/ui/badge";
import type { Dependency } from "@/lib/project/blueprint";
import { cn } from "@/lib/utils";

export function DependencyTree({ deps }: { deps: Dependency[] }) {
  function branch(parentId?: string) {
    const group = deps.filter(d => d.parentId === parentId);
    if (!group.length) return null;
    return <ul className={cn("space-y-3", parentId && "mt-3 border-l border-border pl-3")}>
      {group.map(d => <li key={d.id}>
        <p className={cn("font-mono text-xs wrap-anywhere", d.weak && "text-accent-amber")}>{d.name} · {d.version}</p>
        <div className="mt-1 flex gap-1"><Badge>{d.ecosystem}</Badge><Badge>{d.scope}</Badge></div>
        {d.reason && <p className="mt-1 text-xs text-accent-amber">{d.reason}</p>}
        {branch(d.id)}
      </li>)}
    </ul>;
  }
  return <aside className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4">
    <h2 className="font-medium tracking-tight">Зависимости · {deps.length}</h2>
    <p className="text-xs text-muted-foreground">Отступ показывает вложенность. <span className="text-accent-amber">Янтарный</span> — требует внимания.</p>
    {branch() ?? <p className="text-sm">Нет данных о пакетах.</p>}
  </aside>;
}
