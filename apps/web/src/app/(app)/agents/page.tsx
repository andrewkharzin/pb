import type { Metadata } from "next";
import Link from "next/link";
import { AgentsClient } from "@/components/agents/agents-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "AI-агенты" };

export default function AgentsPage() {
  return (
    <>
      <PageHeader
        eyebrow="AI-агенты"
        title="Агенты с правами, а не чёрный ящик"
        description="Каждый агент — узел графа: своя роль, права и журнал действий. Опасное действие ждёт подтверждения человека."
        actions={
          <>
            <Badge variant="violet">agents</Badge>
            <Button asChild variant="secondary"><Link href="/brain">AI-диспетчер</Link></Button>
          </>
        }
      />
      <div className="mt-5"><AgentsClient /></div>
    </>
  );
}
