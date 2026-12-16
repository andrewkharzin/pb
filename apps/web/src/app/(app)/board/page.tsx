import type { Metadata } from "next";
import { ArrowUpRight, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { BoardClient } from "@/components/board/board-client";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { demoProject } from "@/lib/demo/data";

export const metadata: Metadata = {
  title: "Канбан — Project Brain",
};

export default function BoardPage() {
  return (
    <>
      <PageHeader
        eyebrow="Канбан с guardrails"
        title="Доска, которая не врёт о готовности"
        description="Перетаскивайте задачи между колонками. Если у задачи есть открытый блокер, переход в «Готово» остановит AI-диспетчер — инвариант графа сильнее drag & drop."
        actions={
          <>
            <Badge variant="emerald">
              <ShieldCheck className="size-3" />
              Инварианты БД
            </Badge>
            <Link
              href="/brain"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 text-xs text-slate-300 transition hover:border-violet-400/30 hover:text-white"
            >
              <Sparkles className="size-3.5 text-violet-300" />
              AI-диспетчер
              <ArrowUpRight className="size-3" />
            </Link>
          </>
        }
      />

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
        <span>
          Проект:{" "}
          <span className="font-medium text-slate-300">{demoProject.name}</span>{" "}
          <span className="font-mono text-[10px] text-slate-600">
            {demoProject.key}
          </span>
        </span>
        <span className="text-slate-700">·</span>
        <span>{demoProject.sprint}</span>
        <span className="text-slate-700">·</span>
        <span className="text-slate-400">
          Попробуйте перетащить BRAIN-27 или BRAIN-31 в «Готово»
        </span>
      </div>

      <BoardClient />
    </>
  );
}
