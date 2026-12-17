"use client";

import {
  ArrowRight,
  Columns3,
  Network,
  Sparkles,
  Wand2,
} from "lucide-react";
import Link from "next/link";
import { useOnboarding } from "@/lib/onboarding/store";

/**
 * Верхняя полоса обзора: либо зовёт описать идею, либо показывает,
 * что проект уже собран диспетчерами — с быстрыми переходами.
 */
export function DashboardPlanBanner() {
  const { plan, hydrated } = useOnboarding();

  if (!hydrated) return null;

  if (!plan) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-primary/[0.04] p-5 sm:p-6">
        <div className="pointer-events-none absolute inset-0 nf-nebula opacity-20" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-accent-cyan">
              <Wand2 className="size-3.5" />
              Начните отсюда
            </p>
            <h2 className="mt-2 font-display text-lg font-semibold tracking-tight text-foreground sm:text-xl">
              Опишите идею — соберём проект автоматически
            </h2>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">
              Не нужно разбираться, что такое канбан или граф. Одна фраза — и
              AI-диспетчеры создадут стадии, задачи, связи и самих помощников.
            </p>
          </div>
          <Link
            href="/onboarding"
            className="nf-glow inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            <Sparkles className="size-4" />
            Описать идею
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card/50 p-5 sm:p-6">
      <div className="pointer-events-none absolute inset-0 nf-nebula opacity-[0.16]" />
      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-accent-emerald">
            <Sparkles className="size-3.5" />
            Проект собран диспетчерами
          </p>
          <h2 className="mt-2 font-display text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            {plan.project.name}
          </h2>
          <p className="mt-1 line-clamp-2 text-xs leading-6 text-muted-foreground">
            {plan.project.description}
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
            <span className="rounded-full border border-border bg-muted/30 px-2.5 py-1">
              {plan.tasks.length} задач
            </span>
            <span className="rounded-full border border-border bg-muted/30 px-2.5 py-1">
              {plan.edges.length} связей
            </span>
            <span className="rounded-full border border-border bg-muted/30 px-2.5 py-1">
              {plan.dispatchers.length} диспетчеров
            </span>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <Link
            href="/board"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm text-foreground transition hover:border-primary/40 hover:bg-muted/40"
          >
            <Columns3 className="size-4" />
            Доска
          </Link>
          <Link
            href="/graph"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm text-foreground transition hover:border-primary/40 hover:bg-muted/40"
          >
            <Network className="size-4" />
            Граф
          </Link>
          <Link
            href="/onboarding"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            Собрать заново
          </Link>
        </div>
      </div>
    </div>
  );
}
