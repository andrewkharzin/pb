"use client";

import { ChevronDown, Sparkles } from "lucide-react";
import { useState } from "react";
import type { Dispatcher, DispatcherTone } from "@/lib/onboarding/plan";
import { cn } from "@/lib/utils";

const toneClasses: Record<DispatcherTone, string> = {
  cyan: "text-accent-cyan border-accent-cyan/25 bg-accent-cyan/10",
  violet: "text-accent-violet border-accent-violet/25 bg-accent-violet/10",
  emerald: "text-accent-emerald border-accent-emerald/25 bg-accent-emerald/10",
  amber: "text-accent-amber border-accent-amber/25 bg-accent-amber/10",
  rose: "text-accent-rose border-accent-rose/25 bg-accent-rose/10",
};

export function DispatcherCard({
  dispatcher,
  defaultOpen = false,
}: {
  dispatcher: Dispatcher;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card/50">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 p-4 text-left transition hover:bg-muted/30"
      >
        <span
          className={cn(
            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border",
            toneClasses[dispatcher.tone],
          )}
        >
          <Sparkles className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-foreground">
            {dispatcher.name}
          </span>
          <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
            {dispatcher.tagline}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "mt-1 size-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="border-t border-border px-4 py-4">
          <p className="text-xs leading-6 text-muted-foreground">
            <span className="font-medium text-foreground">Зачем нужен. </span>
            {dispatcher.why}
          </p>

          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">
            Как применяется
          </p>
          <ul className="mt-2 space-y-1.5">
            {dispatcher.how.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-xs leading-5 text-foreground/90"
              >
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-4 rounded-xl border border-border bg-muted/30 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">
              Пример на вашем проекте
            </p>
            <p className="mt-1.5 text-xs leading-5 text-foreground/90">
              {dispatcher.sample}
            </p>
          </div>

          <p className="mt-3 inline-flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <span className="size-1.5 rounded-full bg-accent-emerald" />
            Следит за: {dispatcher.watches.toLowerCase()}
          </p>
        </div>
      )}
    </article>
  );
}
