"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Panel } from "@/components/ui/panel";
import { useAgents } from "@/lib/agents/use-agents";
import { rubles } from "@/lib/value/use-value-model";

export function AgentStrip() {
  const { agents, pending, totalCost } = useAgents();
  return (
    <Panel className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm [overflow-wrap:anywhere]">
      <strong>Агентов: {agents.length}</strong>
      <span className="text-muted-foreground">· Ждут ответа: {pending}</span>
      <span className="text-accent-emerald">· Стоимость: {rubles(totalCost)}</span>
      <Link href="/agents" className="ml-auto inline-flex items-center gap-1 font-medium text-foreground hover:underline">
        AI-агенты <ArrowRight className="size-4" />
      </Link>
    </Panel>
  );
}
