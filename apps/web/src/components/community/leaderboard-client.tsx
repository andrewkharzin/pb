"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bot,
  CheckCircle2,
  ChevronRight,
  Crown,
  Flame,
  GitCommitHorizontal,
  GitPullRequest,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
  Users,
  X,
} from "lucide-react";
import {
  demoUsers,
  directionLabels,
  periodLabels,
  type DemoUser,
  type LeaderboardPeriod,
} from "@/lib/demo/users";
import { cn } from "@/lib/utils";
import { AnimatedNumber } from "./animated-number";
import { UserAvatar } from "./user-avatar";

const periods: LeaderboardPeriod[] = ["week", "month", "year"];

const periodHints: Record<LeaderboardPeriod, string> = {
  week: "Последние 7 дней",
  month: "Последние 30 дней",
  year: "Последние 12 месяцев",
};

function DeltaBadge({ value }: { value: number }) {
  const positive = value >= 0;
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
      {positive ? (
        <TrendingUp className="size-3 text-accent-emerald" />
      ) : (
        <TrendingDown className="size-3 text-accent-rose" />
      )}
      {positive ? "+" : ""}
      {value.toFixed(1)}%
    </span>
  );
}

function PodiumCard({
  user,
  rank,
  maxScore,
  period,
}: {
  user: DemoUser;
  rank: number;
  maxScore: number;
  period: LeaderboardPeriod;
}) {
  const stats = user.periods[period];
  const first = rank === 1;
  const width = Math.max(8, Math.round((stats.score / maxScore) * 100));

  return (
    <Link
      href={`/u/${user.username}`}
      style={{ animationDelay: `${(rank - 1) * 80}ms` }}
      className={cn(
        "nf-podium-in group relative flex flex-col rounded-xl border p-5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        rank === 1 && "order-1 md:order-2 md:-mt-4",
        rank === 2 && "order-2 md:order-1",
        rank === 3 && "order-3 md:order-3",
        first
          ? "border-foreground/15 bg-card"
          : "nf-card",
      )}
    >
      {first && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-24 rounded-t-xl"
        >
          <div className="absolute inset-0 nf-blueprint opacity-[0.04]" />
        </div>
      )}

      <div className="relative flex items-center justify-between">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums",
            first
              ? "border-border bg-surface-2 text-foreground"
              : "border-border bg-surface-2 text-muted-foreground",
          )}
        >
          {first ? <Crown className="size-3.5" /> : <Trophy className="size-3" />}
          #{rank}
        </span>
        <DeltaBadge value={stats.delta} />
      </div>

      <div className="relative mx-auto mt-5 w-fit">
        <UserAvatar user={user} size="lg" online />
        {user.verified && (
          <BadgeCheck
            aria-label="Подтверждённый участник"
            className="absolute -right-1 bottom-0 size-4 rounded-full bg-background text-accent-ink"
          />
        )}
      </div>

      <div className="relative mt-3 min-w-0">
        <h3 className="truncate font-display text-base font-medium tracking-tight text-foreground">
          {user.name}
        </h3>
        <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
          @{user.username}
        </p>
        <p className="mt-1.5 truncate text-xs text-muted-foreground">
          {user.role}
        </p>
      </div>

      <div className="relative mt-5">
        <p className="font-display text-3xl font-medium tracking-tight tabular-nums text-foreground sm:text-4xl">
          <AnimatedNumber value={stats.score} duration={1100} />
        </p>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          очков активности
        </p>
      </div>

      <div className="relative mt-4">
        <div className="h-1 overflow-hidden rounded-full bg-surface-2">
          <div
            key={`${period}-${user.username}`}
            className="nf-bar-in h-full rounded-full bg-foreground/70"
            style={{ width: `${width}%` }}
          />
        </div>
      </div>

      <dl className="relative mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border pt-4 text-left">
        {[
          { icon: GitCommitHorizontal, label: "Коммиты", value: stats.commits },
          { icon: CheckCircle2, label: "Задачи", value: stats.tasks },
          { icon: GitPullRequest, label: "Ревью", value: stats.reviews },
          { icon: Bot, label: "AI-прогоны", value: stats.aiRuns },
        ].map((metric) => (
          <div key={metric.label} className="flex items-center gap-2">
            <metric.icon className="size-3.5 shrink-0 text-muted-foreground/70" />
            <div className="min-w-0">
              <dt className="truncate text-[10px] text-muted-foreground">
                {metric.label}
              </dt>
              <dd className="text-xs font-medium tabular-nums text-foreground">
                {metric.value}
              </dd>
            </div>
          </div>
        ))}
      </dl>

      <span className="relative mt-4 inline-flex items-center justify-center gap-1 text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
        Открыть профиль
        <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

export function LeaderboardClient({ users = demoUsers }: { users?: DemoUser[] }) {
  const [period, setPeriod] = useState<LeaderboardPeriod>("week");
  const [query, setQuery] = useState("");

  const ranked = useMemo(
    () =>
      [...users].sort(
        (a, b) => b.periods[period].score - a.periods[period].score,
      ),
    [users, period],
  );

  const rankByUser = useMemo(
    () => new Map(ranked.map((user, index) => [user.username, index + 1])),
    [ranked],
  );

  const maxScore = ranked[0]?.periods[period].score ?? 1;

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!normalizedQuery) return ranked;
    return ranked.filter((user) =>
      [
        user.name,
        user.username,
        user.role,
        user.company,
        directionLabels[user.direction],
        ...user.skills,
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery),
    );
  }, [ranked, normalizedQuery]);

  const periodTotal = useMemo(
    () =>
      ranked.reduce(
        (totals, user) => {
          const stats = user.periods[period];
          totals.score += stats.score;
          totals.tasks += stats.tasks;
          totals.commits += stats.commits;
          totals.reviews += stats.reviews;
          totals.aiRuns += stats.aiRuns;
          return totals;
        },
        { score: 0, tasks: 0, commits: 0, reviews: 0, aiRuns: 0 },
      ),
    [ranked, period],
  );

  const metricLeaders = useMemo(
    () => [
      {
        key: "commits",
        label: "Больше коммитов",
        icon: GitCommitHorizontal,
        accent: "cyan" as const,
        user: [...ranked].sort(
          (a, b) => b.periods[period].commits - a.periods[period].commits,
        )[0],
        value: (user: DemoUser) => user.periods[period].commits,
      },
      {
        key: "tasks",
        label: "Больше задач",
        icon: CheckCircle2,
        accent: "violet" as const,
        user: [...ranked].sort(
          (a, b) => b.periods[period].tasks - a.periods[period].tasks,
        )[0],
        value: (user: DemoUser) => user.periods[period].tasks,
      },
      {
        key: "reviews",
        label: "Больше ревью",
        icon: GitPullRequest,
        accent: "amber" as const,
        user: [...ranked].sort(
          (a, b) => b.periods[period].reviews - a.periods[period].reviews,
        )[0],
        value: (user: DemoUser) => user.periods[period].reviews,
      },
      {
        key: "ai",
        label: "Больше AI-прогонов",
        icon: Sparkles,
        accent: "emerald" as const,
        user: [...ranked].sort(
          (a, b) => b.periods[period].aiRuns - a.periods[period].aiRuns,
        )[0],
        value: (user: DemoUser) => user.periods[period].aiRuns,
      },
    ],
    [ranked, period],
  );

  const topThree = ranked.slice(0, 3);

  return (
    <div className="space-y-8">
      <section
        aria-label="Пьедестал активности"
        className={cn(
          "grid gap-4 md:grid-cols-3 md:items-end",
          normalizedQuery && "hidden",
        )}
      >
        {topThree.map((user, index) => (
          <PodiumCard
            key={`${period}-${user.username}`}
            user={user}
            rank={index + 1}
            maxScore={maxScore}
            period={period}
          />
        ))}
      </section>

      <section className="nf-card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-border p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div
              role="tablist"
              aria-label="Период рейтинга"
              className="inline-flex w-fit items-center gap-1 rounded-xl border border-border bg-surface-2 p-1"
            >
              {periods.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={period === item}
                  onClick={() => setPeriod(item)}
                  className={cn(
                    "relative rounded-lg px-3 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    period === item
                      ? "bg-card font-medium text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {periodLabels[item]}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-muted-foreground">
              {periodHints[period]}
            </span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:justify-end">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                inputMode="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Найти участника…"
                aria-label="Поиск участников"
                className="h-9 w-full rounded-xl border border-border bg-background/70 pl-9 pr-8 text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Очистить поиск"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] text-muted-foreground">
              <span className="nf-pulse-dot size-1.5 rounded-full bg-accent-emerald" />
              {filtered.length} из {users.length} участников
            </span>
          </div>
        </div>

        {!filtered.length ? (
          <div className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-xl border border-border bg-surface-2">
              <Search className="size-5 text-muted-foreground" />
            </span>
            <div>
              <p className="text-sm font-medium text-foreground">
                Никого не нашли по запросу «{query.trim()}»
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Попробуйте имя, username или роль.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-xs font-medium text-accent-ink transition-colors hover:text-foreground"
            >
              Сбросить поиск
            </button>
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[2.5rem_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,12rem)_2rem] gap-3 border-b border-border bg-surface-2 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground lg:grid">
              <span>#</span>
              <span>Участник</span>
              <span>Вклад</span>
              <span className="text-right">Очки</span>
              <span />
            </div>

            <ol className="divide-y divide-border">
              {filtered.map((user, index) => {
                const stats = user.periods[period];
                const rank = rankByUser.get(user.username) ?? index + 1;
                const width = Math.max(
                  6,
                  Math.round((stats.score / maxScore) * 100),
                );

                return (
                  <li
                    key={`${period}-${user.username}`}
                    className="nf-page-in group relative px-4 py-3.5 transition-colors hover:bg-surface-hover/40"
                    style={{ animationDelay: `${Math.min(index * 35, 280)}ms` }}
                  >
                    <div className="grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-2 lg:grid-cols-[2.5rem_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,12rem)_2rem] lg:gap-3">
                      <span
                        className={cn(
                          "font-mono text-xs font-medium tabular-nums",
                          rank <= 3
                            ? "text-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {String(rank).padStart(2, "0")}
                      </span>

                      <Link
                        href={`/u/${user.username}`}
                        className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <UserAvatar user={user} size="md" />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-medium text-foreground">
                              {user.name}
                            </span>
                            {user.verified && (
                              <BadgeCheck className="size-3.5 shrink-0 text-accent-ink" />
                            )}
                          </span>
                          <span className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-muted-foreground">
                            <span className="font-mono">@{user.username}</span>
                            <span className="text-muted-foreground/40">·</span>
                            <span className="truncate">{user.role}</span>
                          </span>
                        </span>
                      </Link>

                      <div className="hidden flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground lg:flex">
                        <span className="inline-flex items-center gap-1.5" title="Коммиты">
                          <GitCommitHorizontal className="size-3.5" />
                          <span className="tabular-nums text-foreground/85">
                            {stats.commits}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5" title="Задачи">
                          <CheckCircle2 className="size-3.5" />
                          <span className="tabular-nums text-foreground/85">
                            {stats.tasks}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5" title="Ревью">
                          <GitPullRequest className="size-3.5" />
                          <span className="tabular-nums text-foreground/85">
                            {stats.reviews}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5" title="AI-прогоны">
                          <Bot className="size-3.5" />
                          <span className="tabular-nums text-foreground/85">
                            {stats.aiRuns}
                          </span>
                        </span>
                      </div>

                      <div className="w-28 text-right sm:w-44">
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="font-display text-sm font-medium tabular-nums text-foreground">
                            <AnimatedNumber value={stats.score} duration={700} />
                          </span>
                          <span className="hidden sm:inline-flex">
                            <DeltaBadge value={stats.delta} />
                          </span>
                        </div>
                        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-2">
                          <div
                            className="nf-bar-in h-full rounded-full bg-foreground/60"
                            style={{
                              width: `${width}%`,
                              animationDelay: `${Math.min(index * 45, 320)}ms`,
                            }}
                          />
                        </div>
                      </div>

                      <Link
                        href={`/u/${user.username}`}
                        aria-label={`Открыть профиль ${user.name}`}
                        className="hidden size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground lg:inline-flex"
                      >
                        <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="nf-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-medium tracking-tight text-foreground">
              <Flame className="size-4 text-muted-foreground" />
              Лидеры по направлениям
            </h2>
            <span className="font-mono text-[10px] text-muted-foreground">
              {periodLabels[period]}
            </span>
          </div>
          <div className="mt-4 space-y-2">
            {metricLeaders.map((leader) => {
              if (!leader.user) return null;
              return (
                <Link
                  key={leader.key}
                  href={`/u/${leader.user.username}`}
                  className="nf-card-interactive flex items-center gap-3 rounded-lg border border-border bg-surface-1 p-3"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-muted-foreground">
                    <leader.icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-muted-foreground">
                      {leader.label}
                    </p>
                    <p className="truncate text-xs font-medium text-foreground">
                      {leader.user.name}
                    </p>
                  </div>
                  <span className="font-display text-sm font-medium tabular-nums text-foreground">
                    <AnimatedNumber value={leader.value(leader.user)} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="nf-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-medium tracking-tight text-foreground">
              <Trophy className="size-4 text-muted-foreground" />
              Как считается рейтинг
            </h2>
            <span className="inline-flex items-center gap-1.5 text-[10px] text-accent-emerald">
              <span className="nf-pulse-dot size-1.5 rounded-full bg-accent-emerald" />
              авто-обновление
            </span>
          </div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            Очки собираются из реальных действий в графе. Один и тот же вклад
            нельзя накрутить: каждая единица привязана к узлу, коммиту или
            принятому AI-выводу.
          </p>

          <dl className="mt-4 grid grid-cols-2 gap-2">
            {[
              { label: "Закрытая задача", points: "+10" },
              { label: "Ревью с решением", points: "+6" },
              { label: "Связанный коммит", points: "+4" },
              { label: "AI-прогон", points: "+8" },
              { label: "Документ и ADR", points: "+5" },
              { label: "Серия дней", points: "×1.15" },
            ].map((rule) => (
              <div
                key={rule.label}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-2 px-2.5 py-2 text-[11px]"
              >
                <dt className="text-muted-foreground">{rule.label}</dt>
                <dd className="font-mono font-medium text-foreground">
                  {rule.points}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
            {[
              { label: "Очков", value: periodTotal.score },
              { label: "Коммитов", value: periodTotal.commits },
              { label: "Задач", value: periodTotal.tasks },
              { label: "AI-прогонов", value: periodTotal.aiRuns },
            ].map((item) => (
              <div key={item.label} className="bg-card/90 px-3 py-2.5">
                <p className="text-[10px] text-muted-foreground">
                  {item.label}
                </p>
                <p className="mt-0.5 font-display text-sm font-medium tabular-nums text-foreground">
                  <AnimatedNumber value={item.value} duration={700} />
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link
              href="/u"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-hover"
            >
              <Users className="size-3.5" />
              Все участники
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Открыть рабочее пространство
              <ChevronRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
