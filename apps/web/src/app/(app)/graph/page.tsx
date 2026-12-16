import type { Metadata } from "next";
import { ArrowUpRight, Network, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { GraphClient } from "@/components/graph/graph-client";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Граф контекста — Project Brain",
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
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 text-xs text-slate-300 transition hover:border-violet-400/30 hover:text-white"
            >
              Зачем это
              <ArrowUpRight className="size-3" />
            </Link>
          </>
        }
      />

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-emerald-300" />
          Связи проверяются триггерами: циклы в blocks и parent_id невозможны
        </span>
        <span className="text-slate-700">·</span>
        <span>Нажмите на соседний узел, чтобы пройти по цепочке</span>
      </div>

      <div className="mt-5">
        <GraphClient initialKey={nodeParam} />
      </div>
    </>
  );
}
