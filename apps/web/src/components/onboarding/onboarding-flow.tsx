"use client";

import {
  ArrowRight,
  Columns3,
  LayoutDashboard,
  Network,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  generatePlan,
  ideaExamples,
  type GeneratedPlan,
} from "@/lib/onboarding/plan";
import { useOnboarding } from "@/lib/onboarding/store";
import { cn } from "@/lib/utils";
import { DispatcherCard } from "./dispatcher-card";
import { GenerationAnimation } from "./generation-animation";

type Stage = "idea" | "generating" | "result";

const stageTaskTone: Record<string, string> = {
  backlog: "border-border bg-muted/40 text-foreground/70",
  todo: "border-accent-cyan/25 bg-accent-cyan/10 text-accent-cyan",
  in_progress: "border-accent-amber/25 bg-accent-amber/10 text-accent-amber",
  review: "border-accent-violet/25 bg-accent-violet/10 text-accent-violet",
  done: "border-accent-emerald/25 bg-accent-emerald/10 text-accent-emerald",
};

export function OnboardingFlow({ onFinish }: { onFinish?: () => void }) {
  const { savePlan } = useOnboarding();
  const [stage, setStage] = useState<Stage>("idea");
  const [idea, setIdea] = useState("");
  const [plan, setPlan] = useState<GeneratedPlan | null>(null);

  useEffect(() => {
    setStage("idea");
    setPlan(null);
  }, []);

  function start() {
    const next = generatePlan(idea);
    setPlan(next);
    setStage("generating");
  }

  function finish() {
    if (plan) savePlan(plan);
    setStage("result");
  }

  if (stage === "idea") {
    return (
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/[0.06] px-3 py-1 text-xs font-medium text-accent-cyan">
            <Sparkles className="size-3.5" />
            Первый шаг
          </span>
          <h2 className="mt-4 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Расскажите, что вы хотите сделать
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
            Не нужно знать, что такое канбан или граф. Опишите идею своими
            словами — AI-диспетчеры сами соберут стадии работы, задачи и связи.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card/60 p-4 sm:p-5">
          <label
            htmlFor="idea"
            className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground"
          >
            Ваша идея
          </label>
          <Textarea
            id="idea"
            value={idea}
            onChange={(event) => setIdea(event.target.value)}
            placeholder="Например: хочу сделать интернет-магазин кофе с доставкой по городу…"
            className="mt-2 min-h-28 resize-none bg-background/60 text-sm"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            {ideaExamples.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setIdea(example)}
                className="rounded-full border border-border bg-muted/30 px-3 py-1 text-[11px] text-muted-foreground transition hover:border-primary/30 hover:text-foreground"
              >
                {example.length > 46 ? `${example.slice(0, 44)}…` : example}
              </button>
            ))}
          </div>

          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] leading-4 text-muted-foreground">
              Можно писать свободно — грамматика и термины не важны.
            </p>
            <button
              type="button"
              onClick={start}
              disabled={idea.trim().length < 4}
              className={cn(
                "nf-glow inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90",
                "disabled:pointer-events-none disabled:opacity-50",
              )}
            >
              <Wand2 className="size-4" />
              Собрать проект
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-2 text-[11px] text-muted-foreground sm:grid-cols-3">
          {[
            "Стадии работы появятся сами",
            "Задачи разложатся по порядку",
            "Блокеры и связи будут отмечены",
          ].map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card/40 px-3 py-2"
            >
              <span className="size-1.5 rounded-full bg-accent-emerald" />
              {item}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (stage === "generating" && plan) {
    return <GenerationAnimation plan={plan} onComplete={finish} />;
  }

  if (!plan) return null;

  const blockedCount = plan.edges.filter((edge) => edge.relation === "blocks")
    .length;

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="mb-6 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-accent-emerald/30 bg-accent-emerald/10 px-3 py-1 text-xs font-medium text-accent-emerald">
          <Sparkles className="size-3.5" />
          Готово за несколько секунд
        </span>
        <h2 className="mt-4 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Ваше рабочее место собрано
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
          Проект «{plan.project.name}» готов: {plan.tasks.length} задач,{" "}
          {plan.edges.length} связей и {plan.dispatchers.length} AI-диспетчеров.
          Доска и граф синхронны — это одно и то же представление.
        </p>
      </div>

      {/* Превью доски */}
      <div className="rounded-2xl border border-border bg-card/50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
            <Columns3 className="size-4 text-primary" />
            Доска проекта
          </span>
          <Badge variant="emerald">
            <span className="size-1.5 rounded-full bg-accent-emerald" />
            синхронизировано с графом
          </Badge>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {plan.stages.map((stageDef) => {
            const stageTasks = plan.tasks.filter(
              (task) => task.status === stageDef.key,
            );
            return (
              <div
                key={stageDef.key}
                className="flex w-52 shrink-0 flex-col rounded-xl border border-border bg-muted/20 p-2"
              >
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-[11px] font-semibold text-foreground">
                    {stageDef.label}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {stageTasks.length}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {stageTasks.map((task) => (
                    <div
                      key={task.id}
                      className={cn(
                        "rounded-lg border p-2 text-[10px] leading-4",
                        stageTaskTone[task.status],
                      )}
                    >
                      <span className="mb-0.5 block font-mono text-[9px] opacity-70">
                        {task.key}
                      </span>
                      {task.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Диспетчеры */}
      <div className="mt-6">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="size-4 text-accent-violet" />
          <h3 className="text-sm font-medium text-foreground">
            Ваши AI-диспетчеры
          </h3>
          <span className="text-[11px] text-muted-foreground">
            нажмите, чтобы понять, зачем каждый нужен
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {plan.dispatchers.map((dispatcher, index) => (
            <DispatcherCard
              key={dispatcher.id}
              dispatcher={dispatcher}
              defaultOpen={index === 0}
            />
          ))}
        </div>
      </div>

      {/* Метрики и действия */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { k: plan.tasks.length, l: "задач на доске" },
          { k: blockedCount, l: "зависимостей (блокеров)" },
          { k: plan.dispatchers.length, l: "AI-диспетчеров" },
        ].map((metric) => (
          <div
            key={metric.l}
            className="rounded-xl border border-border bg-card/50 px-4 py-3"
          >
            <div className="font-display text-2xl font-semibold tabular-nums text-foreground">
              {metric.k}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {metric.l}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => {
            setStage("idea");
            setPlan(null);
          }}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm text-muted-foreground transition hover:bg-muted/40 hover:text-foreground"
        >
          <RotateCcw className="size-4" />
          Собрать заново
        </button>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            href="/board"
            onClick={onFinish}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm text-foreground transition hover:border-primary/40 hover:bg-muted/40"
          >
            <Columns3 className="size-4" />
            Открыть доску
          </Link>
          <Link
            href="/graph"
            onClick={onFinish}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm text-foreground transition hover:border-primary/40 hover:bg-muted/40"
          >
            <Network className="size-4" />
            Открыть граф
          </Link>
          <Link
            href="/dashboard"
            onClick={onFinish}
            className="nf-glow inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            <LayoutDashboard className="size-4" />
            В рабочее место
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
