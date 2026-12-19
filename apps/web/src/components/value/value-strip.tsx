"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Panel } from "@/components/ui/panel";
import { rubles, useValueModel } from "@/lib/value/use-value-model";

export function ValueStrip() {
  const { moneyInPlay, reputation, momentum, conversion } = useValueModel();
  return (
    <Panel className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm [overflow-wrap:anywhere]">
      <strong className="text-foreground">На кону {rubles(moneyInPlay)}</strong>
      <span className="text-muted-foreground">Репутация: {reputation.level}</span>
      <span className="text-muted-foreground">{momentum.streakDays} дней подряд</span>
      <span>Конверсия {conversion}%</span>
      <Link href="/value" className="ml-auto inline-flex items-center gap-1 font-medium text-foreground hover:underline">
        Ценность <ArrowRight className="size-4" />
      </Link>
    </Panel>
  );
}
