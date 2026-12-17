import type { Metadata } from "next";
import { ArrowUpRight, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { BoardClient } from "@/components/board/board-client";
import { ProjectMetaLine } from "@/components/onboarding/project-meta-line";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { ProjectViewTabs } from "@/components/workspace/project-view-tabs";

export const metadata: Metadata = {
  title: "Канбан",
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
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-muted/30 px-3.5 text-xs text-foreground/90 transition hover:border-primary/30 hover:text-foreground"
            >
              <Sparkles className="size-3.5 text-accent-violet" />
              AI-диспетчер
              <ArrowUpRight className="size-3" />
            </Link>
          </>
        }
      />

      <ProjectMetaLine hint="Попробуйте перетащить задачу с открытым блокером в «Готово»" />

      <ProjectViewTabs className="mt-4" />

      <div className="mt-4">
        <BoardClient />
      </div>
    </>
  );
}
