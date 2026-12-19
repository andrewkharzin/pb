"use client";

import { HelpCircle, Sparkles } from "lucide-react";
import { useState } from "react";
import { DispatcherCard } from "@/components/onboarding/dispatcher-card";
import { getDispatcherCatalog } from "@/lib/onboarding/plan";
import { useOnboarding } from "@/lib/onboarding/store";
import { cn } from "@/lib/utils";

export function DispatcherExplainer() {
  const { plan } = useOnboarding();
  const [showCatalog, setShowCatalog] = useState(false);

  // Если проект собран — показываем диспетчеров этого проекта.
  // Иначе — полный каталог как объяснение «что это такое».
  const active = plan?.dispatchers ?? getDispatcherCatalog();
  const catalog = getDispatcherCatalog();
  const list = plan && !showCatalog ? active : catalog;

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Sparkles className="size-4 text-muted-foreground" />
            Что такое AI-диспетчеры
          </h2>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">
            Диспетчер — это автоматический помощник, который следит за одной
            понятной вещью и подсказывает, что делать. Их не нужно настраивать:
            они включаются вместе с проектом. Раскройте карточку, чтобы
            прочитать простыми словами, зачем он нужен и как применяется.
          </p>
        </div>
        {plan && (
          <button
            type="button"
            onClick={() => setShowCatalog((value) => !value)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-3 text-[11px] text-muted-foreground transition hover:text-foreground"
          >
            <HelpCircle className="size-3.5" />
            {showCatalog
              ? "Показать диспетчеров проекта"
              : "Показать весь каталог"}
          </button>
        )}
      </div>

      <div
        className={cn(
          "mt-4 grid gap-3",
          list.length > 3 ? "sm:grid-cols-2" : "sm:grid-cols-1",
        )}
      >
        {list.map((dispatcher, index) => (
          <DispatcherCard
            key={dispatcher.id}
            dispatcher={dispatcher}
            defaultOpen={index === 0}
          />
        ))}
      </div>
    </section>
  );
}
