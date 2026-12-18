import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { ValueClient } from "@/components/value/value-client";

export const metadata: Metadata = { title: "Ценность" };

export default function ValuePage() {
  return (
    <>
      <PageHeader
        eyebrow="Value OS"
        title="Идея становится деньгами или репутацией"
        description="Канбан — это топливо. Результат — деньги или репутация: воронка, импульс и следующее лучшее действие."
        actions={
          <>
            <Badge variant="cyan">value-os</Badge>
            <Button asChild variant="secondary">
              <Link href="/portfolio">Portfolio Forge</Link>
            </Button>
          </>
        }
      />
      <div className="mt-5">
        <ValueClient />
      </div>
    </>
  );
}
