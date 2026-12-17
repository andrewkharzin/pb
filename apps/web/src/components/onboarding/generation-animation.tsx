"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  buildGenerationSteps,
  type GeneratedPlan,
} from "@/lib/onboarding/plan";

type Props = {
  plan: GeneratedPlan;
  onComplete: () => void;
};

/**
 * Анимация процесса: шаг за шагом показывает, как AI-диспетчер
 * превращает одну фразу в стадии, задачи, связи и диспетчеров.
 */
export function GenerationAnimation({ plan, onComplete }: Props) {
  const steps = useMemo(() => buildGenerationSteps(plan), [plan]);
  const [active, setActive] = useState(0);
  const [revealedTasks, setRevealedTasks] = useState(0);

  // Проходим по шагам с человеческой, но не томительной скоростью.
  useEffect(() => {
    if (active >= steps.length) {
      const done = window.setTimeout(onComplete, 700);
      return () => window.clearTimeout(done);
    }

    const delay = active === 3 ? 820 : 620;
    const timer = window.setTimeout(() => setActive((n) => n + 1), delay);
    return () => window.clearTimeout(timer);
  }, [active, onComplete, steps.length]);

  // Карточки «проявляются» на шаге создания задач.
  useEffect(() => {
    if (active < 4) return;
    if (revealedTasks >= plan.tasks.length) return;
    const timer = window.setTimeout(
      () => setRevealedTasks((n) => n + 1),
      Math.max(45, 260 / plan.tasks.length),
    );
    return () => window.clearTimeout(timer);
  }, [active, plan.tasks.length, revealedTasks]);

  const progress = Math.min(100, (active / steps.length) * 100);
  const showTasks = active >= 4;
  const showEdges = active >= 5;
  const showDispatchers = active >= 6;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      {/* Левая колонка — журнал шагов */}
      <div className="order-2 lg:order-1">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
            <Sparkles className="size-4 text-primary" />
            AI-диспетчеры собирают проект
          </p>
          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
            {Math.round(progress)}%
          </span>
        </div>

        <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-gradient-to-r from-accent-cyan via-accent-violet to-accent-magenta transition-[width] duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <ol className="space-y-1">
          {steps.map((step, index) => {
            const state =
              index < active ? "done" : index === active ? "active" : "todo";
            return (
              <li
                key={step.title}
                className={cn(
                  "flex items-start gap-3 rounded-xl border px-3 py-2.5 transition-all duration-300",
                  state === "active"
                    ? "border-primary/30 bg-primary/[0.06]"
                    : state === "done"
                      ? "border-transparent bg-transparent"
                      : "border-transparent opacity-45",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px]",
                    state === "done"
                      ? "border-accent-emerald/40 bg-accent-emerald/15 text-accent-emerald"
                      : state === "active"
                        ? "border-primary/40 bg-primary/15 text-primary"
                        : "border-border text-muted-foreground",
                  )}
                >
                  {state === "done" ? (
                    <Check className="size-3" />
                  ) : state === "active" ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block text-[13px] font-medium",
                      state === "todo"
                        ? "text-muted-foreground"
                        : "text-foreground",
                    )}
                  >
                    {step.title}
                  </span>
                  {state !== "todo" && (
                    <span className="mt-0.5 block text-[11px] leading-4 text-muted-foreground">
                      {step.detail}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Правая колонка — живая схема проекта */}
      <div className="order-1 lg:order-2">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-[oklch(0.14_0.02_264)] p-4">
          <div className="pointer-events-none absolute inset-0 nf-stars opacity-30" />
          <div className="pointer-events-none absolute inset-0 nf-nebula opacity-20" />

          <div className="relative">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                {plan.project.key} · workspace
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-emerald/30 bg-accent-emerald/10 px-2 py-0.5 text-[10px] text-accent-emerald">
                <span className="size-1.5 animate-pulse rounded-full bg-accent-emerald" />
                {plan.domain.label}
              </span>
            </div>

            {/* Мини-канбан */}
            <div className="grid grid-cols-5 gap-1.5">
              {plan.stages.map((stage, stageIndex) => {
                const stageTasks = plan.tasks.filter(
                  (task) => task.status === stage.key,
                );
                return (
                  <div
                    key={stage.key}
                    className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-1.5"
                  >
                    <div className="mb-1.5 flex items-center gap-1">
                      <span className="size-1.5 rounded-full bg-primary/70" />
                      <span className="truncate text-[8.5px] font-medium text-foreground/70">
                        {stage.label}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {stageTasks.map((task) => {
                        const visible =
                          showTasks &&
                          plan.tasks
                            .slice(0, revealedTasks)
                            .some((item) => item.id === task.id);
                        return (
                          <div
                            key={task.id}
                            className={cn(
                              "h-4 rounded-[4px] border transition-all duration-300",
                              visible
                                ? "border-primary/25 bg-primary/15 opacity-100"
                                : "border-white/[0.04] bg-white/[0.03] opacity-40",
                            )}
                            style={{
                              transitionDelay: `${stageIndex * 40}ms`,
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Узлы графа, появляющиеся на шаге связей */}
            <div className="relative mt-4 h-28 overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02]">
              <svg viewBox="0 0 360 112" className="h-full w-full">
                <g opacity={showEdges ? 1 : 0} className="transition-opacity duration-700">
                  {plan.edges.slice(0, 14).map((edge, index) => {
                    const from = plan.positions[edge.sourceId];
                    const to = plan.positions[edge.targetId];
                    if (!from || !to) return null;
                    return (
                      <line
                        key={edge.id}
                        x1={20 + (from.x - 100) * 0.32}
                        y1={14 + (from.y - 70) * 0.28}
                        x2={20 + (to.x - 100) * 0.32}
                        y2={14 + (to.y - 70) * 0.28}
                        stroke={
                          edge.relation === "blocks"
                            ? "var(--accent-rose)"
                            : "var(--accent-cyan)"
                        }
                        strokeWidth="1"
                        strokeOpacity="0.5"
                        strokeDasharray={edge.relation === "blocks" ? "4 4" : undefined}
                        className={edge.relation === "blocks" ? "nf-link" : undefined}
                        style={{ animationDelay: `${index * 0.2}s` }}
                      />
                    );
                  })}
                </g>
                {plan.tasks.slice(0, 14).map((task, index) => {
                  const pos = plan.positions[task.id];
                  if (!pos) return null;
                  return (
                    <circle
                      key={task.id}
                      cx={20 + (pos.x - 100) * 0.32}
                      cy={14 + (pos.y - 70) * 0.28}
                      r={3}
                      fill={
                        task.status === "done"
                          ? "var(--accent-emerald)"
                          : task.status === "in_progress"
                            ? "var(--accent-amber)"
                            : "var(--accent-cyan)"
                      }
                      className={showTasks ? "nf-node" : undefined}
                      style={{ animationDelay: `${index * 0.12}s` }}
                      opacity={showTasks ? 1 : 0.15}
                    />
                  );
                })}
              </svg>
            </div>

            {/* Чипы диспетчеров */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {plan.dispatchers.map((dispatcher, index) => (
                <span
                  key={dispatcher.id}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] transition-all duration-300",
                    showDispatchers
                      ? "border-accent-violet/30 bg-accent-violet/10 text-accent-violet opacity-100"
                      : "border-white/10 text-muted-foreground/50 opacity-40",
                  )}
                  style={{ transitionDelay: `${index * 70}ms` }}
                >
                  <Sparkles className="size-2.5" />
                  {dispatcher.name.replace("Диспетчер ", "")}
                </span>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Это демо-анимация. В рабочей версии те же шаги выполняют реальные
          AI-диспетчеры на вашем проекте.
        </p>
      </div>
    </div>
  );
}
