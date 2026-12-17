import type { Metadata } from "next";
import { ArrowUpRight, CalendarRange, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { ProjectMetaLine } from "@/components/onboarding/project-meta-line";
import { TimelineClient } from "@/components/timeline/timeline-client";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { ProjectViewTabs } from "@/components/workspace/project-view-tabs";

export const metadata: Metadata = { title: "Таймлайн" };

export default function TimelinePage() {
  return (
    <>
      <PageHeader
        eyebrow="Таймлайн"
        title="Сроки видны, а не угадываются"
        description="Диаграмма Ганта строится по тем же узлам и связям, что и граф. Блокеры задают порядок задач, а приоритет и прогресс определяют длительность."
        actions={
          <>
            <Badge variant="cyan">
              <CalendarRange className="size-3" /> sprint timeline
            </Badge>
            <Link href="/why" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted/30 px-3.5 text-xs text-foreground/90 hover:border-accent-violet/30 hover:text-foreground">
              Зачем это <ArrowUpRight className="size-3" />
            </Link>
          </>
        }
      />
      <ProjectMetaLine hint="Перетащите край бара, чтобы увидеть, как это читают диспетчеры" />
      <ProjectViewTabs className="mt-4" />
      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <ShieldCheck className="size-3.5 shrink-0 text-accent-emerald" />
        Сроки расчётные. Нажмите на полосу задачи, чтобы проверить зависимости в графе.
      </div>
      <div className="mt-5"><TimelineClient /></div>
    </>
  );
}
