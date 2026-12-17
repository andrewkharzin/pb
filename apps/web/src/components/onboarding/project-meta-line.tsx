"use client";

import { demoProject } from "@/lib/demo/data";
import { useOnboarding } from "@/lib/onboarding/store";

/**
 * Строка с текущим проектом: берёт собранный в онбординге проект,
 * а без него — демо-проект. Используется в шапках доски и графа.
 */
export function ProjectMetaLine({ hint }: { hint?: string }) {
  const { plan } = useOnboarding();
  const project = plan?.project ?? demoProject;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
      <span>
        Проект:{" "}
        <span className="font-medium text-foreground/90">{project.name}</span>{" "}
        <span className="font-mono text-[10px] text-muted-foreground/70">
          {project.key}
        </span>
      </span>
      <span className="text-muted-foreground/50">·</span>
      <span>{project.sprint}</span>
      {hint && (
        <>
          <span className="text-muted-foreground/50">·</span>
          <span className="text-muted-foreground">{hint}</span>
        </>
      )}
    </div>
  );
}
