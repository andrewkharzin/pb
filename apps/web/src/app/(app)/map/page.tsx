import type { Metadata } from "next";
import { GitFork, Map as MapIcon } from "lucide-react";
import Link from "next/link";
import { ProjectMapClient } from "@/components/map/project-map-client";
import { ProjectMetaLine } from "@/components/onboarding/project-meta-line";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { ProjectViewTabs } from "@/components/workspace/project-view-tabs";

export const metadata: Metadata = {
  title: "Карта проекта",
};

export default function ProjectMapPage() {
  return (
    <>
      <PageHeader
        eyebrow="Карта проекта"
        title="Атлас репозитория: видно, что заденет изменение"
        description="После импорта репозитория NodiFly строит карту областей, модулей и связей. Симулятор удара показывает радиус изменения, а инсайты — узкие места, хрупкие мосты и щиты."
        actions={
          <>
            <Badge variant="cyan">
              <MapIcon className="size-3" />
              living map
            </Badge>
            <Button asChild variant="secondary">
              <Link href="/import">
                <GitFork className="size-3.5" />
                Импорт репозитория
              </Link>
            </Button>
          </>
        }
      />
      <ProjectMetaLine hint="Нажмите узел · включите маршрут или симулятор удара" />
      <ProjectViewTabs className="mt-4" />
      <div className="mt-5">
        <ProjectMapClient />
      </div>
    </>
  );
}
