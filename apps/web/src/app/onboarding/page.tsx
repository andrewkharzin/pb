import type { Metadata } from "next";
import { ShieldCheck, Sparkles } from "lucide-react";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { SkipOnboardingButton } from "@/components/onboarding/skip-onboarding-button";
import { SiteShell } from "@/components/site/site-shell";

export const metadata: Metadata = {
  title: "Сборка проекта",
  description:
    "Опишите идею — AI-диспетчеры соберут стадии, задачи, связи и самих диспетчеров.",
};

export default function OnboardingPage() {
  return (
    <SiteShell
      footer={false}
      headerAction={
        <>
          <span className="hidden items-center gap-1.5 text-[11px] text-muted-foreground lg:inline-flex">
            <ShieldCheck className="size-3.5" />
            Демо-режим без Supabase
          </span>
          <SkipOnboardingButton />
        </>
      }
    >
      <div className="nf-container py-10 sm:py-14">
        <div className="mb-8 inline-flex items-center rounded-md border border-border bg-surface-2 px-3 py-1 font-mono text-[11px] font-medium text-muted-foreground">
          <Sparkles className="size-3.5 text-accent-ink" />
          Онбординг NodiFly
        </div>
        <OnboardingFlow />
      </div>
    </SiteShell>
  );
}
