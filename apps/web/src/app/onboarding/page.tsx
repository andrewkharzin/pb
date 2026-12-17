import type { Metadata } from "next";
import { ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { SkipOnboardingButton } from "@/components/onboarding/skip-onboarding-button";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export const metadata: Metadata = {
  title: "Сборка проекта",
  description:
    "Опишите идею — AI-диспетчеры соберут стадии, задачи, связи и самих диспетчеров.",
};

export default function OnboardingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 nf-stars opacity-30" />
      <div className="pointer-events-none absolute inset-0 nf-nebula opacity-[0.22]" />
      <div className="pointer-events-none absolute inset-0 nf-grid opacity-50" />

      <header className="relative border-b border-border/70">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6">
          <Logo brand />
          <nav className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:inline-flex">
              <ShieldCheck className="size-3.5" />
              Демо-режим без Supabase
            </span>
            <ThemeToggle />
            <SkipOnboardingButton />
          </nav>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-14">
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-400/[0.08] px-3 py-1 text-xs text-accent-violet">
          <Sparkles className="size-3.5" />
          Онбординг NodiFly
        </div>
        <OnboardingFlow />
      </main>
    </div>
  );
}
