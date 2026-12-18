import type { Metadata } from "next";
import { ArrowUpRight, Network, ShieldCheck, Webhook } from "lucide-react";
import Link from "next/link";
import { IntegrationsClient } from "@/components/integrations/integrations-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Panel } from "@/components/ui/panel";

export const metadata: Metadata = {
  title: "Git-интеграции",
};

export default function IntegrationsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Git-интеграции"
        title="Коммиты сами находят свои задачи"
        description="Gitea, GitHub и GitLab связываются с графом через вебхуки. Ключ NF-123 в коммите или ветке превращается в git_link, а повторные доставки не создают дублей."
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

      <aside className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 text-sm">
        <p className="min-w-0 flex-[1_1_20rem]">Уже есть репозиторий? Импортируйте его — NodiFly соберёт канбан и граф</p>
        <Button asChild className="h-auto w-full whitespace-normal sm:w-auto">
          <Link href="/import">Импортировать репозиторий</Link>
        </Button>
      </aside>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span>
          Попробуйте изменить сообщение в Autolink playground и нажать «Создать
          git_link»
        </span>
        <span className="text-muted-foreground/50">·</span>
        <span>Повторное нажатие имитирует идемпотентную доставку вебхука</span>
      </div>

      <Panel className="mt-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-muted/30">
              <Network className="size-4 text-accent-violet" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium">MCP-сервер</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Граф задач доступен внешним AI-клиентам (Claude, Cursor) по
                Model Context Protocol. Только чтение: каждый запрос выполняется
                JWT вызывающего, поэтому RLS решает, что видно.
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[
                  "list_projects",
                  "project_summary",
                  "list_tasks",
                  "get_task",
                  "get_subgraph",
                  "list_blocked",
                ].map((tool) => (
                  <span
                    key={tool}
                    className="rounded-md border border-border bg-muted/30 px-1.5 py-0.5 font-mono text-[11px] text-foreground/90"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <span className="rounded-md border border-emerald-400/20 bg-emerald-400/10 px-2 py-1 text-[11px] text-accent-emerald">
            работает · /functions/v1/mcp
          </span>
        </div>
      </Panel>

      <div className="mt-5">
        <IntegrationsClient />
      </div>
    </>
  );
}
