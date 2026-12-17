import type { Metadata } from "next";
import { ArrowUpRight, ShieldCheck, Webhook } from "lucide-react";
import Link from "next/link";
import { IntegrationsClient } from "@/components/integrations/integrations-client";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Git-интеграции — Project Brain",
};

export default function IntegrationsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Git-интеграции"
        title="Коммиты сами находят свои задачи"
        description="Gitea, GitHub и GitLab связываются с графом через вебхуки. Ключ BRAIN-123 в коммите или ветке превращается в git_link, а повторные доставки не создают дублей."
        actions={
          <>
            <Badge variant="emerald">
              <ShieldCheck className="size-3" />
              Vault secrets
            </Badge>
            <Link
              href="/graph"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted/30 px-3.5 text-xs text-foreground/90 transition hover:border-cyan-400/30 hover:text-foreground"
            >
              <Webhook className="size-3.5 text-accent-cyan" />
              Связи в графе
              <ArrowUpRight className="size-3" />
            </Link>
          </>
        }
      />

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span>
          Попробуйте изменить сообщение в Autolink playground и нажать «Создать
          git_link»
        </span>
        <span className="text-muted-foreground/50">·</span>
        <span>Повторное нажатие имитирует идемпотентную доставку вебхука</span>
      </div>

      <div className="mt-5">
        <IntegrationsClient />
      </div>
    </>
  );
}
