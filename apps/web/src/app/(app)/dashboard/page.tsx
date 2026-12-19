import type { Metadata } from "next";
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CheckCircle2,
  CircleDot,
  Columns3,
  Network,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import {
  ContextCapsule,
  CriticalChain,
  DashboardPulse,
  PulseProvider,
} from "@/components/dashboard/dashboard-pulse";
import { DashboardPlanBanner } from "@/components/onboarding/dashboard-plan-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Panel } from "@/components/ui/panel";
import { AgentStrip } from "@/components/agents/agent-strip";
import { ActiveUsersStrip } from "@/components/community/active-users-strip";
import { ValueStrip } from "@/components/value/value-strip";
import { demoActivity, demoAiRuns } from "@/lib/demo/data";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Обзор",
};

const toneClasses = {
  cyan: "border-accent-cyan/20 bg-accent-cyan/10 text-accent-cyan",
  violet: "border-accent-violet/20 bg-accent-violet/10 text-accent-violet",
  rose: "border-accent-rose/20 bg-accent-rose/10 text-accent-rose",
  amber: "border-accent-amber/20 bg-accent-amber/10 text-accent-amber",
  emerald: "border-accent-emerald/20 bg-accent-emerald/10 text-accent-emerald",
};

const quickLinks = [
  {
    href: "/value",
    icon: TrendingUp,
    title: "Value OS",
    text: "Деньги и репутация: воронка, импульс и следующее лучшее действие.",
  },
  {
    href: "/board",
    icon: Columns3,
    title: "Канбан с guardrails",
    text: "Попробуйте завершить заблокированную задачу — AI не даст.",
  },
  {
    href: "/graph",
    icon: Network,
    title: "Живой граф контекста",
    text: "Блокеры, документы и коммиты в одном интерактивном полотне.",
  },
  {
    href: "/brain",
    icon: Sparkles,
    title: "AI-диспетчер",
    text: "Соберите контекстную капсулу и запустите разбор задачи.",
  },
  {
    href: "/portfolio",
    icon: BriefcaseBusiness,
    title: "Portfolio Forge",
    text: "Портфолио из доказательств: задач, коммитов и документов.",
  },
];

export default function DashboardPage() {
  return (
    <PulseProvider>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Обзор"
          title="Пульт проекта"
          description="Ценность, критическая цепочка, AI-прогоны и контекст — всё рабочее пространство на одном экране."
          actions={
            <>
              <Badge variant="emerald">
                <span className="size-1.5 rounded-full bg-accent-emerald" />
                live demo
              </Badge>
              <Button asChild variant="secondary">
                <Link href="/onboarding">
                  <Sparkles className="text-accent-violet" />
                  Собрать проект
                </Link>
              </Button>
            </>
          }
        />
        <DashboardPlanBanner />
        <ValueStrip />
        <AgentStrip />
        <ActiveUsersStrip />

        <DashboardPulse />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {quickLinks.map(({ href, icon: Icon, title, text }, index) => (
            <Link
              key={href}
              href={href}
              className="group nf-feature relative [--ease-standard:ease-out] hover:border-primary/40 rounded-2xl border border-border bg-card/50 p-4 hover:bg-muted/40"
            >
              <div className="relative flex items-center justify-between">
                <span className="flex size-8 items-center justify-center rounded-lg border border-border bg-muted/40">
                  <Icon className="size-4 text-accent-cyan" />
                </span>
                <span
                  aria-hidden
                  className="ml-auto mr-2 rounded border border-border px-1.5 font-mono text-[10px] text-muted-foreground"
                >
                  0{index + 1}
                </span>
                <ArrowUpRight className="size-3.5 text-muted-foreground/70 group-hover:text-foreground" />
              </div>
              <h3 className="relative mt-4 text-sm font-medium text-foreground">
                {title}
              </h3>
              <p className="relative mt-1.5 text-[11px] leading-5 text-muted-foreground">
                {text}
              </p>
            </Link>
          ))}
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <CriticalChain />

          <Panel className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
                <span
                  aria-hidden
                  className="font-mono text-[11px] text-primary"
                >
                  01
                </span>
                <ActivityIcon />
                Лента контекста
              </h2>
              <span className="text-[10px] text-muted-foreground/70">
                live demo
              </span>
            </div>
            <div className="nf-hairline-divider mt-3 text-primary/35" />

            <div className="mt-4 space-y-3">
              {demoActivity.map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <span
                    className={cn(
                      "mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border",
                      toneClasses[item.tone],
                    )}
                  >
                    <CircleDot className="size-3" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] leading-5 text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {item.actor}
                      </span>{" "}
                      {item.action}{" "}
                      <span className="font-mono text-[10px] text-accent-cyan">
                        {item.target}
                      </span>
                    </p>
                    <p className="text-[10px] text-muted-foreground/70">
                      {item.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
                <span
                  aria-hidden
                  className="font-mono text-[11px] text-primary"
                >
                  01
                </span>
                <TrendingUp className="size-4 text-accent-cyan" />
                Последние AI-прогоны
              </h2>
              <Link
                href="/brain"
                className="text-[11px] text-accent-cyan hover:text-accent-cyan"
              >
                Все прогоны
              </Link>
            </div>
            <div className="nf-hairline-divider mt-3 text-primary/35" />
            <div className="mt-4 space-y-2">
              {demoAiRuns.slice(0, 3).map((run) => (
                <div
                  key={run.id}
                  className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 p-3"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/30">
                    <Sparkles className="size-3.5 text-accent-violet" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-foreground">
                      {run.label}
                    </p>
                    <p className="truncate text-[10px] text-muted-foreground">
                      {run.taskKey} · {run.model} · {run.time}
                    </p>
                  </div>
                  <Badge
                    variant={
                      run.status === "running"
                        ? "amber"
                        : run.status === "failed"
                          ? "rose"
                          : "emerald"
                    }
                  >
                    {run.status === "running"
                      ? "running"
                      : run.status === "failed"
                        ? "failed"
                        : "done"}
                  </Badge>
                </div>
              ))}
            </div>
          </Panel>

          <ContextCapsule />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-muted/20 px-5 py-4">
          <p className="text-[11px] leading-5 text-muted-foreground">
            <span className="font-medium text-foreground/90">
              Не ещё один трекер.
            </span>{" "}
            Граф, guardrails и доказательства вместо ручных статусов.
          </p>
          <Link
            href="/why"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-accent-cyan hover:text-accent-cyan"
          >
            Чем NodiFly отличается
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </PulseProvider>
  );
}

function ActivityIcon() {
  return <CheckCircle2 className="size-4 text-accent-emerald" />;
}
