import type { Metadata } from "next";
import { ArrowUpRight, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { BoardClient } from "@/components/board/board-client";
import { ProjectMetaLine } from "@/components/onboarding/project-meta-line";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
            <Button asChild variant="secondary">
              <Link href="/brain">
                <Sparkles className="text-muted-foreground" />
                AI-диспетчер
                <ArrowUpRight className="size-3" />
              </Link>
            </Button>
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
