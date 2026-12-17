"use client";

import { ArrowUpRight } from "lucide-react";
import { useRouter } from "next/navigation";

/**
 * «Пропустить» в онбординге: помечает онбординг пройденным,
 * чтобы модал в рабочем месте не всплывал снова, и уводит в обзор.
 */
export function SkipOnboardingButton() {
  const router = useRouter();

  function skip() {
    try {
      localStorage.setItem("nf-onboarding-dismissed", "1");
    } catch {
      // ignore
    }
    router.push("/dashboard");
  }

  return (
    <button
      type="button"
      onClick={skip}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted/30 px-3 text-xs text-foreground/90 transition hover:border-primary/40 hover:text-foreground"
    >
      Пропустить
      <ArrowUpRight className="size-3" />
    </button>
  );
}
