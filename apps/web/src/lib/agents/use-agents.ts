"use client";

import { useEffect, useMemo, useState } from "react";
import { demoEdges, demoNodes, demoProject } from "@/lib/demo/data";
import { useOnboarding } from "@/lib/onboarding/store";
import { buildAgentModel, updateActionState, type AgentModel } from "./model";

export function useAgents() {
  const { plan } = useOnboarding();
  const base = useMemo(() => {
    const tasks = plan?.tasks ?? demoNodes.filter((node) => ["task", "bug", "story"].includes(node.type));
    return buildAgentModel(tasks, plan?.edges ?? demoEdges, plan?.project ?? demoProject);
  }, [plan]);
  const [model, setModel] = useState<AgentModel>(base);
  useEffect(() => setModel(base), [base]);
  return {
    ...model,
    approve: (id: string) => setModel((current) => updateActionState(current, id, "approved")),
    reject: (id: string) => setModel((current) => updateActionState(current, id, "rejected")),
  };
}
