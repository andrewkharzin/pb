"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useOnboarding } from "@/lib/onboarding/store";
import { parseRepoUrl } from "@/lib/repo/analyze";
import { cn } from "@/lib/utils";
import { openDeployGate } from "./deploy-gate";

export function ContextBanner({ className }: { className?: string }) {
  const { plan } = useOnboarding();
  const source = plan && parseRepoUrl(plan.idea) ? "репозитория" : "вашей идеи";
  return (
    <aside className={cn(
      "flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2.5 text-xs leading-5",
      plan ? "border-foreground/20 bg-surface-2" : "border-accent-amber/25 bg-accent-amber/5",
      className,
    )}>
      <div className="min-w-0 flex-[1_1_18rem] wrap-anywhere">
        <span className={cn("mr-2 inline-block size-2 rounded-full", plan ? "bg-primary" : "bg-accent-amber")} />
        <strong>{plan ? `Собрано из ${source}: ${plan.project.name}` : "Демо-проект NodiFly"}</strong>
        {!plan && <span className="ml-2 text-muted-foreground">Доска ниже — из демо. Опишите идею, и она соберётся из вашего контекста.</span>}
      </div>
      {plan ? (
        <>
          <Button size="sm" variant="secondary" onClick={openDeployGate}>Задеплоить проект</Button>
          <Link className="underline underline-offset-4" href="/onboarding">Изменить</Link>
        </>
      ) : <Button size="sm" asChild><Link href="/onboarding">Описать идею</Link></Button>}
    </aside>
  );
}
