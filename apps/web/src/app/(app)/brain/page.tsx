import type { Metadata } from "next";
import { BrainCircuit, ShieldCheck, Workflow } from "lucide-react";
import { BrainClient } from "@/components/brain/brain-client";
import { DispatcherExplainer } from "@/components/brain/dispatcher-explainer";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "AI-диспетчер",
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
        title="Помощники, которые следят за проектом"
        description="AI-диспетчеры — это небольшие автоматические помощники. Каждый следит за своей частью работы: блокерами, связями, качеством или сроками. Не нужно быть техническим специалистом, чтобы ими пользоваться."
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
          <BrainCircuit className="size-3.5 text-muted-foreground" />
          Прогоны сохраняются в ai_runs: модель, токены, стоимость, контекст
        </span>
        <span className="text-muted-foreground/50">·</span>
        <span>Демо-режим: разбор имитируется на клиенте</span>
      </div>

      <div className="mt-5 space-y-6">
        <DispatcherExplainer />
        <BrainClient initialTaskKey={taskParam} />
      </div>
    </>
  );
}
