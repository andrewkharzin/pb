"use client";

import { useMemo } from "react";
import { demoEdges, demoNodes, demoProject } from "@/lib/demo/data";
import { useOnboarding } from "@/lib/onboarding/store";
import { buildValueModel, type ValueModel } from "./model";

const number = new Intl.NumberFormat("ru-RU");

export function rubles(amount: number) {
  return `₽${number.format(amount)}`;
}

export function useValueModel(): ValueModel {
  const { plan } = useOnboarding();
  return useMemo(() => {
    const tasks = plan?.tasks ?? demoNodes.filter((node) => ["task", "bug", "story"].includes(node.type));
    const project = plan
      ? { key: plan.project.key, name: plan.project.name, progress: tasks.length }
      : demoProject;
    return buildValueModel(tasks, plan?.edges ?? demoEdges, project);
  }, [plan]);
}
