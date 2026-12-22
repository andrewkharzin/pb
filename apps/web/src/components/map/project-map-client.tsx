"use client";

import { Map as MapIcon } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useOnboarding } from "@/lib/onboarding/store";
import { demoProjectMap } from "@/lib/project/map";
import { ProjectMap } from "./project-map";

export function ProjectMapClient() {
  const { plan, hydrated } = useOnboarding();

  if (!hydrated) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Загрузка карты проекта…
      </p>
    );
  }

  const map = plan?.inspection?.map ?? demoProjectMap;
  const isDemo = !plan?.inspection?.map;

  return (
    <div className="min-w-0 space-y-4">
      {isDemo ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-2 px-4 py-3 text-xs text-muted-foreground">
          <p className="min-w-0 wrap-anywhere">
            <span className="font-medium text-foreground">
              Демо-карта NodiFly.
            </span>{" "}
            {plan
              ? "Проект собран из идеи — импортируйте репозиторий, чтобы построить его карту."
              : "Импортируйте репозиторий — карта построится из его областей, модулей и связей."}
          </p>
          <Button asChild size="sm">
            <Link href="/import">Импортировать репозиторий</Link>
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
          <span>
            Проект:{" "}
            <span className="font-medium text-foreground/90">
              {map.project.name}
            </span>{" "}
            <span className="font-mono text-[10px] text-muted-foreground/70">
              {map.project.key}
            </span>
          </span>
          <span className="text-muted-foreground/50">·</span>
          <span className="font-mono">{map.project.repo}</span>
          <Badge variant="cyan">
            <MapIcon className="size-3" />
            repo map
          </Badge>
        </div>
      )}

      <ProjectMap map={map} />
    </div>
  );
}
