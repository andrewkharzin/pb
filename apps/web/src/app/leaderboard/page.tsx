import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  GitCommitHorizontal,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { AnimatedNumber } from "@/components/community/animated-number";
import { LeaderboardClient } from "@/components/community/leaderboard-client";
import { UserAvatar } from "@/components/community/user-avatar";
import { SiteShell } from "@/components/site/site-shell";
import { Button } from "@/components/ui/button";
import { demoUsers } from "@/lib/demo/users";

export const metadata: Metadata = {
  title: "Рейтинг активности",
  description:
    "Самые активные участники NodiFly: вклад в граф, задачи, коммиты, ревью и AI-прогоны за неделю, месяц и год.",
};

export default function LeaderboardPage() {
  const weekTotals = demoUsers.reduce(
    (totals, user) => {
      const stats = user.periods.week;
      totals.score += stats.score;
      totals.commits += stats.commits;
      totals.aiRuns += stats.aiRuns;
      return totals;
    },
    { score: 0, commits: 0, aiRuns: 0 },
  );

  const top = [...demoUsers].sort(
    (a, b) => b.periods.week.score - a.periods.week.score,
  );

  return (
    <SiteShell active="/leaderboard">
      <section className="relative border-b border-border/60">
        <div className="nf-container py-14 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
            <div>
              <p className="nf-eyebrow">Сообщество · Рейтинг активности</p>
              <h1 className="mt-4 max-w-3xl text-balance font-display text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Самые активные участники{" "}
                <span className="nf-brand-gradient">NodiFly.</span>
              </h1>
              <p className="mt-6 max-w-2xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                Рейтинг собирается из реального вклада в граф: закрытых задач,
                связанных коммитов, ревью и проверенных AI-прогонов. Никаких
                накруток — каждая единица привязана к доказательству.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild className="nf-glow h-11 rounded-xl px-5">
                  <Link href="/u">
                    <Users />
                    Все участники
                    <ArrowRight />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-11 rounded-xl px-5"
                >
                  <Link href="/dashboard">
                    Открыть рабочее пространство
                  </Link>
                </Button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="nf-pulse-dot size-1.5 rounded-full bg-accent-emerald" />
                  Обновляется в реальном времени
                </span>
                <span className="text-muted-foreground/40">·</span>
                <span>Недельный срез — {demoUsers.length} участников</span>
              </div>
            </div>

            <div className="nf-card relative overflow-hidden rounded-2xl bg-card/60 p-5 sm:p-6">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 nf-nebula opacity-20"
              />
              <div
                aria-hidden
                className="nf-orbit pointer-events-none absolute -right-16 -top-20 size-56 rounded-full border border-dashed border-foreground/10"
              />

              <div className="relative flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-base font-semibold tracking-tight text-foreground">
                  <Trophy className="size-4 text-accent-amber" />
                  Неделя в цифрах
                </h2>
                <span className="rounded-full border border-border bg-background/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                  7 дней
                </span>
              </div>

              <div className="relative mt-4 flex items-center gap-3">
                <div className="flex -space-x-2">
                  {top.slice(0, 4).map((user) => (
                    <Link
                      key={user.username}
                      href={`/u/${user.username}`}
                      aria-label={user.name}
                      className="rounded-full ring-2 ring-card transition-transform hover:-translate-y-0.5"
                    >
                      <UserAvatar user={user} size="sm" />
                    </Link>
                  ))}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground">
                    {demoUsers.length} участников в рейтинге
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    Лидер недели —{" "}
                    <Link
                      href={`/u/${top[0]?.username ?? ""}`}
                      className="text-accent-cyan transition-opacity hover:opacity-80"
                    >
                      {top[0]?.name}
                    </Link>
                  </p>
                </div>
              </div>

              <dl className="relative mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border">
                {[
                  {
                    label: "Очков за неделю",
                    value: weekTotals.score,
                    icon: Sparkles,
                    tone: "text-accent-cyan",
                  },
                  {
                    label: "Коммитов",
                    value: weekTotals.commits,
                    icon: GitCommitHorizontal,
                    tone: "text-accent-violet",
                  },
                  {
                    label: "AI-прогонов",
                    value: weekTotals.aiRuns,
                    icon: Bot,
                    tone: "text-accent-emerald",
                  },
                  {
                    label: "Участников",
                    value: demoUsers.length,
                    icon: Users,
                    tone: "text-accent-amber",
                  },
                ].map((stat) => (
                  <div key={stat.label} className="bg-card/90 p-4">
                    <dt className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      <stat.icon className={`size-3.5 ${stat.tone}`} />
                      {stat.label}
                    </dt>
                    <dd className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-foreground">
                      <AnimatedNumber value={stat.value} duration={1000} />
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="relative mt-4 text-[11px] leading-5 text-muted-foreground">
                <span className="font-medium text-foreground">Как попасть в топ:</span>{" "}
                закрывайте задачи с доказательствами, связывайте коммиты и
                оставляйте содержательные ревью. Недельный сброс — каждый
                понедельник.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-label="Рейтинг участников"
        className="nf-container py-10 sm:py-14"
      >
        <LeaderboardClient users={demoUsers} />
      </section>
    </SiteShell>
  );
}
