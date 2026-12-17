"use client";

import { Rocket, Sparkles, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOnboarding } from "@/lib/onboarding/store";
import { OnboardingFlow } from "./onboarding-flow";

const DISMISS_KEY = "nf-onboarding-dismissed";

/**
 * Первый запуск: если пользователь ещё не описал идею, показываем
 * модал прямо в рабочем месте. После сборки проекта модал больше не мешает.
 */
export function OnboardingGate() {
  const { plan, hydrated } = useOnboarding();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!hydrated || plan) return;
    let alreadyDismissed = false;
    try {
      alreadyDismissed = localStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      // ignore
    }
    if (!alreadyDismissed) setOpen(true);
  }, [hydrated, plan]);

  function close() {
    setOpen(false);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  }

  // После сборки проекта помощник больше не нужен.
  if (!hydrated || plan) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg transition hover:bg-primary/90"
      >
        <Wand2 className="size-4" />
        Описать идею
      </button>

      <Dialog open={open} onOpenChange={(value) => !value && close()}>
        <DialogContent className="max-h-[92vh] w-full max-w-5xl overflow-y-auto p-0 sm:max-w-5xl">
          <div className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-0 nf-stars opacity-25" />
            <div className="pointer-events-none absolute inset-0 nf-nebula opacity-20" />
            <DialogHeader className="relative border-b border-border px-6 py-5">
              <DialogTitle className="flex items-center gap-2 font-display text-lg">
                <span className="flex size-7 items-center justify-center rounded-lg border border-primary/25 bg-primary/10">
                  <Sparkles className="size-4 text-primary" />
                </span>
                Добро пожаловать в NodiFly
              </DialogTitle>
              <DialogDescription>
                Опишите идею одним предложением — AI-диспетчеры соберут
                канбан, граф и самих диспетчеров. Канбан и граф не нужно
                настраивать вручную: это одно рабочее место.
              </DialogDescription>
            </DialogHeader>

            <div className="relative px-6 py-6">
              <OnboardingFlow onFinish={close} />

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <p className="inline-flex items-center gap-2 text-[11px] text-muted-foreground">
                  <Rocket className="size-3.5" />
                  Можно пропустить и вернуться позже — кнопка «Описать идею»
                  справа внизу.
                </p>
                <button
                  type="button"
                  onClick={close}
                  className="inline-flex h-9 items-center rounded-lg px-3 text-xs text-muted-foreground transition hover:bg-muted/40 hover:text-foreground"
                >
                  Позже
                </button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
