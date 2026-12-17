import type { Metadata } from "next";
import { ArrowUpRight, Network, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { GraphClient } from "@/components/graph/graph-client";
import { ProjectMetaLine } from "@/components/onboarding/project-meta-line";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { ProjectViewTabs } from "@/components/workspace/project-view-tabs";

export const metadata: Metadata = {
  title: "Граф контекста",
};

type GraphPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function GraphPage({ searchParams }: GraphPageProps) {
  const params = await searchParams;
  const nodeParam = Array.isArray(params.node)
    ? params.node[0]
    : params.node;

  return (
    <>
      <PageHeader
        eyebrow="Живой граф"
        title="Задача — это не карточка, а узел контекста"
        description="Blocks, документы, коммиты и AI-связи в одном полотне. Выберите узел, чтобы увидеть, от чего он зависит, что на него ссылается и какой контекст получит AI."
        actions={
          <>
            <Badge variant="cyan">
              <Network className="size-3" />
              nodes + edges
            </Badge>
            <Link
              href="/why"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted/30 px-3.5 text-xs text-foreground/90 hover:border-accent-violet/30 hover:text-foreground"
            >
              Зачем это
              <ArrowUpRight className="size-3" />
            </Link>
          </>
        }
      />

      <ProjectMetaLine hint="Нажмите на соседний узел, чтобы пройти по цепочке" />
      <ProjectViewTabs className="mt-4" />

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-accent-emerald" />
          Связи проверяются триггерами: циклы в blocks и parent_id невозможны
        </span>
      </div>

      <div className="mt-5">
        <GraphClient initialKey={nodeParam} />
      </div>
    </>
  );
}
