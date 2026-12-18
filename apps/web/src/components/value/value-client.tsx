"use client";

import { ArrowRight, TrendingUp } from "lucide-react";
import Link from "next/link";
import { openDeployGate } from "@/components/onboarding/deploy-gate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { rubles, useValueModel } from "@/lib/value/use-value-model";

function Bar({ percent, color }: { percent: number; color: string }) {
  return (
    <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${percent}%` }} />
    </div>
  );
}

export function ValueClient() {
  const { moneyInPlay, earned, potential, reputation, nextAction, tasks, funnel, conversion, momentum } = useValueModel();
  const byAmount = (a: typeof tasks[number], b: typeof tasks[number]) => b.amount - a.amount;
  const moneyTop = tasks.filter((task) => task.kind === "money").sort(byAmount).slice(0, 4);
  const repTop = tasks.filter((task) => task.kind === "reputation").sort(byAmount).slice(0, 3);
  const top = [...moneyTop, ...repTop].sort(byAmount);
  const maxMoney = Math.max(1, ...funnel.map((stage) => stage.money));
  const Trend = momentum.trend === "up" ? TrendingUp : ArrowRight;

  return (
    <div className="space-y-5 [overflow-wrap:anywhere]">
      <div className="nf-page-in grid gap-4 md:grid-cols-2" style={{ animationDelay: "0ms" }}>
        <Panel className="flex flex-col p-5">
          <h2 className="text-sm font-medium">Деньги на кону</h2>
          <p className="my-3 text-3xl font-semibold tracking-tight text-accent-emerald sm:text-4xl">
            {rubles(moneyInPlay)}
          </p>
          <p className="mt-auto text-sm text-muted-foreground">
            Заработано {rubles(earned)} · Потенциал {rubles(potential)}
          </p>
          <Bar percent={moneyInPlay ? earned / moneyInPlay * 100 : 0} color="bg-accent-emerald" />
        </Panel>
        <Panel className="flex flex-col p-5">
          <h2 className="text-sm font-medium">Репутация</h2>
          <div className="my-3 flex flex-wrap items-center gap-3">
            <span className="text-3xl font-semibold tracking-tight text-accent-violet sm:text-4xl">{reputation.score}</span>
            <Badge variant="violet">{reputation.level}</Badge>
          </div>
          <p className="mt-auto text-sm text-muted-foreground">До «{reputation.next}» · {reputation.levelProgress}%</p>
          <Bar percent={reputation.levelProgress} color="bg-accent-violet" />
        </Panel>
      </div>

      <div className="nf-page-in" style={{ animationDelay: "35ms" }}>
        <Panel className="border-primary/25 bg-primary/5 p-5">
          <h2 className="text-sm font-medium text-primary">Следующее лучшее действие</h2>
          {nextAction ? (
            <>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="cyan" className="font-mono">{nextAction.taskKey}</Badge>
                <h3 className="text-lg font-semibold">{nextAction.title}</h3>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{nextAction.why}</p>
            </>
          ) : (
            <p className="mt-3 text-sm">Все ценные задачи закрыты — снимите следующий блокер.</p>
          )}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button asChild><Link href="/board">Открыть в канбане</Link></Button>
            {nextAction && <Button asChild variant="secondary"><Link href="/brain">Запустить разбор</Link></Button>}
          </div>
        </Panel>
      </div>

      <div className="nf-page-in" style={{ animationDelay: "70ms" }}>
        <Panel className="space-y-2 p-5">
          <h2 className="mb-4 font-semibold">Топ ценностей</h2>
          {top.map((task) => {
            const money = task.kind === "money";
            return (
              <Link key={task.taskId} href="/board" className="nf-work-card flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={money ? "emerald" : "violet"}>{money ? "Деньги" : "Репутация"}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">{task.key}</span>
                    <span className="text-sm font-medium">{task.title}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{task.reason}</p>
                </div>
                <strong className={`shrink-0 text-sm tabular-nums ${money ? "text-accent-emerald" : "text-accent-violet"}`}>
                  {money ? rubles(task.amount) : `+${task.amount} реп`}
                </strong>
              </Link>
            );
          })}
        </Panel>
      </div>

      <div className="nf-page-in" style={{ animationDelay: "105ms" }}>
        <Panel className="space-y-4 p-5">
          <h2 className="font-semibold">Воронка ценности</h2>
          {funnel.map((stage) => (
            <div key={stage.key}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums">
                <span className="font-medium">{stage.label}</span>
                <span className="text-muted-foreground">{stage.tasks} задач</span>
                <span className="ml-auto">{rubles(stage.money)}</span>
              </div>
              <Bar percent={Math.max(3, stage.money / maxMoney * 100)} color="bg-accent-emerald" />
            </div>
          ))}
          <p className="text-sm">Конверсия в результат: <strong>{conversion}%</strong></p>
        </Panel>
      </div>

      <div className="nf-page-in" style={{ animationDelay: "140ms" }}>
        <Panel className="p-5">
          <h2 className="font-semibold">Импульс</h2>
          <div className="mt-3 flex flex-col gap-2 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <strong className="text-accent-cyan">{momentum.streakDays} дней подряд</strong>
            <span className="text-muted-foreground">{momentum.activeDays} активных дней</span>
            <span className="flex items-center gap-2 sm:ml-auto">
              <Trend className="size-4 text-accent-cyan" aria-label={momentum.trend === "up" ? "Рост" : "Без изменений"} />
              Сегодня {rubles(momentum.todayValue)}
            </span>
          </div>
          <div aria-hidden className="flex h-24 items-end gap-2">
            {momentum.weekBars.map((height, i) => (
              <div key={i} className="flex-1 rounded-t bg-accent-cyan" style={{ height: `${height}%` }} />
            ))}
          </div>
        </Panel>
      </div>

      <div className="nf-page-in" style={{ animationDelay: "175ms" }}>
        <Panel className="p-5">
          <h2 className="font-semibold">Опубликуйте доказательства и монетизируйте</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Соберите готовые задачи, документы и коммиты в портфолио. Покажите заказчику результат и предложите следующий проект.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button asChild><Link href="/portfolio">Открыть Portfolio Forge</Link></Button>
            <Button variant="secondary" onClick={() => openDeployGate()}>Задеплоить</Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
