"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Progress } from "@/components/ui/progress";
import type { Agent } from "@/lib/agents/model";
import { useAgents } from "@/lib/agents/use-agents";
import { rubles } from "@/lib/value/use-value-model";

const permissions = { read: "Чтение", propose: "Предложение", write: "Запись", release: "Релиз" };
const kinds = { analyze: "Анализ", propose: "Предложение", edit: "Правка", verify: "Проверка", release: "Релиз" };
const statuses = {
  awaiting_approval: ["amber", "Ждёт подтверждения"],
  active: ["emerald", "Активен"],
  idle: ["slate", "Простаивает"],
} as const;
const states = { logged: "В журнале", approved: "Подтверждено", rejected: "Отклонено" };

function AgentCard({ agent }: { agent: Agent }) {
  const [variant, label] = statuses[agent.status];
  return (
    <Panel className="min-w-0 space-y-3 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold">{agent.name}</h3>
        <Badge variant={agent.color}>{agent.roleLabel}</Badge>
        <Badge variant={variant}>{label}</Badge>
      </div>
      <div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
        <span>Область: {agent.scopeLabel}</span>
        <span>Автономность: {agent.autonomy}%</span>
      </div>
      <Progress value={agent.autonomy} />
      <div className="flex flex-wrap gap-1.5">
        {agent.permissions.map((permission) => <Badge key={permission}>{permissions[permission]}</Badge>)}
      </div>
      <p className="text-xs text-muted-foreground">
        Прогонов: {agent.runs} · Токенов: {agent.tokens.toLocaleString("ru-RU")} · {rubles(agent.costUsd)}
      </p>
    </Panel>
  );
}

export function AgentsClient() {
  const { agents, actions, pending, totalRuns, totalCost, approve, reject } = useAgents();
  return (
    <div className="space-y-5 [overflow-wrap:anywhere]">
      <div className="nf-page-in grid gap-4 sm:grid-cols-3" style={{ animationDelay: "0ms" }}>
        {[
          { label: "Нужен ответ", value: pending, color: pending ? "text-accent-violet" : "" },
          { label: "Прогонов", value: totalRuns, color: "" },
          { label: "Стоимость", value: rubles(totalCost), color: "text-accent-emerald" },
        ].map(({ label, value, color }) => (
          <Panel key={label} className="p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${color}`}>{value}</p>
          </Panel>
        ))}
      </div>
      <section className="nf-page-in space-y-3" style={{ animationDelay: "35ms" }}>
        <h2 className="text-lg font-semibold">Агенты</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {agents.map((agent) => <AgentCard key={agent.id} agent={agent} />)}
        </div>
      </section>
      <section className="nf-page-in" style={{ animationDelay: "70ms" }}>
        <Panel className="p-5">
          <h2 className="text-lg font-semibold">Журнал действий</h2>
          {!actions.length && <p className="mt-3 text-sm text-muted-foreground">Действий пока нет.</p>}
          <ul className="divide-y divide-border">
            {actions.map((action) => {
              const agent = agents.find((item) => item.id === action.agentId)!;
              return (
                <li key={action.id} className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
                  <div className="min-w-0 flex-1 basis-80">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong>{agent.name}</strong>
                      <Badge variant={agent.color}>{agent.roleLabel}</Badge>
                      <span>{kinds[action.kind]}</span>
                      <Badge className="max-w-full font-mono whitespace-normal">{action.taskKey}</Badge>
                      <span className="text-xs text-muted-foreground">{action.minutesAgo} мин назад</span>
                    </div>
                    <p className="mt-1 text-muted-foreground">{action.summary}</p>
                  </div>
                  <div className="flex flex-wrap gap-2" aria-live="polite">
                    {action.state === "pending" ? (
                      <>
                        <Button size="sm" onClick={() => approve(action.id)}>Подтвердить</Button>
                        <Button size="sm" variant="secondary" onClick={() => reject(action.id)}>Отклонить</Button>
                      </>
                    ) : (
                      <Badge variant={action.state === "rejected" ? "rose" : "emerald"}>{states[action.state]}</Badge>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      </section>
      <section className="nf-page-in" style={{ animationDelay: "105ms" }}>
        <Panel className="p-5">
          <h2 className="font-semibold">Права простыми словами</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Агент действует в рамках прав пользователя, который его запустил. Действия логируются; запись и релиз требуют подтверждения.
          </p>
        </Panel>
      </section>
    </div>
  );
}
