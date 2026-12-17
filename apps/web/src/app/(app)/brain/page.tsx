import type { Metadata } from "next";
import { BrainCircuit, ShieldCheck, Workflow } from "lucide-react";
import { BrainClient } from "@/components/brain/brain-client";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "AI-диспетчер — Project Brain",
};

type BrainPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function BrainPage({ searchParams }: BrainPageProps) {
  const params = await searchParams;
  const taskParam = Array.isArray(params.task) ? params.task[0] : params.task;

  return (
    <>
      <PageHeader
        eyebrow="AI-диспетчер"
        title="AI, который видит подграф, а не карточку"
        description="Соберите контекстную капсулу из задачи, блокеров, документов и Git-связей. Запустите разбор — и получите план со ссылками на доказательства, а не общие советы."
        actions={
          <>
            <Badge variant="violet">
              <Workflow className="size-3" />
              pgflow ready
            </Badge>
            <Badge variant="emerald">
              <ShieldCheck className="size-3" />
              guardrails
            </Badge>
          </>
        }
      />

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <BrainCircuit className="size-3.5 text-accent-violet" />
          Прогоны сохраняются в ai_runs: модель, токены, стоимость, контекст
        </span>
        <span className="text-muted-foreground/50">·</span>
        <span>Демо-режим: разбор имитируется на клиенте</span>
      </div>

      <div className="mt-5">
        <BrainClient initialTaskKey={taskParam} />
      </div>
    </>
  );
}
