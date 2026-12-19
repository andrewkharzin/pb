import type { Metadata } from "next";
import Link from "next/link";
import { GitFork } from "lucide-react";
import { IntakeHub } from "@/components/intake/intake-hub";
import { ProjectMetaLine } from "@/components/onboarding/project-meta-line";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Импорт проекта" };

export default function ImportPage() {
  return (
    <>
      <PageHeader
        eyebrow="Импорт проекта"
        title="Три способа построить проект"
        description="Опишите идею, укажите репозиторий или изучите правила анализа по ссылке на сервис."
        actions={<>
          <Badge variant="cyan"><GitFork className="size-3" /> import</Badge>
          <Button asChild variant="secondary"><Link href="/integrations">Интеграции</Link></Button>
        </>}
      />
      <ProjectMetaLine hint="Демо-анализ: структура строится на клиенте" />
      <div className="mt-5"><IntakeHub /></div>
    </>
  );
}
