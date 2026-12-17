import type { Metadata } from "next";
import Link from "next/link";
import { GitFork } from "lucide-react";
import { ImportFlow } from "@/components/import/import-flow";
import { ProjectMetaLine } from "@/components/onboarding/project-meta-line";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Импорт репозитория" };

export default function ImportPage() {
  return (
    <>
      <PageHeader
        eyebrow="Из репозитория"
        title="Готовый проект из репозитория"
        description="Укажите ссылку на GitHub, GitLab или Gitea и получите образ проекта с задачами, канбаном и графом связей."
        actions={<>
          <Badge variant="cyan"><GitFork className="size-3" /> import</Badge>
          <Button asChild variant="secondary" size="sm"><Link href="/integrations">Интеграции</Link></Button>
        </>}
      />
      <ProjectMetaLine hint="Демо-анализ: структура строится на клиенте" />
      <div className="mt-5"><ImportFlow /></div>
    </>
  );
}
