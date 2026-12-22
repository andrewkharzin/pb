import type { Metadata } from "next";
import { Radio, Waves } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PulseClient } from "@/components/pulse/pulse-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PulseProvider } from "@/lib/collab/store";

export const metadata: Metadata = {
  title: "Пульс проекта",
};

export default function PulsePage() {
  return (
    <>
      <PageHeader
        eyebrow="Пульс проекта"
        title="Коммуникационная ткань вокруг графа, а не отдельный чат"
        description="Любая сущность — задача, узел карты, файл, коммит или инсайт — становится объектом обсуждения. Решения резонируют на связанные сущности, круги фиксируют коллективный выбор, а эстафеты передают контекст без потерь."
        actions={
          <>
            <Badge variant="violet">
              <Waves className="size-3" />
              resonance
            </Badge>
            <Badge variant="emerald">
              <Radio className="size-3" />
              live pulse
            </Badge>
            <Button asChild variant="secondary">
              <Link href="/map">Карта проекта</Link>
            </Button>
          </>
        }
      />
      <div className="mt-5">
        <PulseProvider>
          <Suspense
            fallback={
              <p role="status" className="text-sm text-muted-foreground">
                Загружаем пульс проекта…
              </p>
            }
          >
            <PulseClient />
          </Suspense>
        </PulseProvider>
      </div>
    </>
  );
}
