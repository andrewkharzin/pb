"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Award,
  Bot,
  BriefcaseBusiness,
  CheckCircle2,
  CircleDot,
  FileText,
  FolderGit2,
  GitCommitHorizontal,
  GitFork,
  GitPullRequest,
  LayoutGrid,
  LockKeyhole,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  directionLabels,
  periodLabels,
  rankedByPeriod,
  type DemoUser,
  type LeaderboardPeriod,
  type UserAccent,
  type UserActivityKind,
  type UserProject,
} from "@/lib/demo/users";
import { cn } from "@/lib/utils";
import { accentClasses } from "./accent";
import { achievementIcons } from "./achievement-icon";
import { AnimatedNumber } from "./animated-number";
import { ContributionHeatmap } from "./contribution-heatmap";

type TabId = "overview" | "projects" | "activity" | "achievements";

const tabs: { id: TabId; label: string; icon: typeof LayoutGrid }[] = [
  { id: "overview", label: "Обзор", icon: LayoutGrid },
  { id: "projects", label: "Проекты", icon: FolderGit2 },
  { id: "activity", label: "Активность", icon: Activity },
  { id: "achievements", label: "Достижения", icon: Award },
];

const activityIcons: Record<UserActivityKind, typeof CircleDot> = {
  commit: GitCommitHorizontal,
  task: CheckCircle2,
  review: GitPullRequest,
  doc: FileText,
  ai: Bot,
  portfolio: BriefcaseBusiness,
  achievement: Trophy,
};

const activityFilters = [
  { id: "all", label: "Все" },
  { id: "code", label: "Код" },
  { id: "tasks", label: "Задачи" },
  { id: "reviews", label: "Ревью" },
  { id: "ai", label: "AI" },
  { id: "docs", label: "Документы" },
] as const;

type ActivityFilter = (typeof activityFilters)[number]["id"];

function matchesActivity(kind: UserActivityKind, filter: ActivityFilter) {
  if (filter === "all") return true;
  if (filter === "code") return kind === "commit";
  if (filter === "tasks") return kind === "task";
  if (filter === "reviews") return kind === "review";
  if (filter === "ai") return kind === "ai";
  return kind === "doc" || kind === "portfolio" || kind === "achievement";
}

function ProjectCard({
  project,
  index,
}: {
  project: UserProject;
  index: number;
}) {
  const accent = accentClasses[project.accent];

  return (
    <Link
      href={project.href}
      className="nf-page-in nf-card-interactive nf-shine group flex flex-col rounded-2xl border border-border bg-card/60 p-4 sm:p-5"
      style={{ animationDelay: `${index * 45}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg border",
              accent.chip,
            )}
          >
            <FolderGit2 className="size-4" />
          </span>
          <h3 className="truncate font-mono text-[13px] font-semibold text-foreground">
            {project.name}
          </h3>
        </div>
        <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground/70 transition-colors group-hover:text-foreground" />
      </div>

      <p className="mt-3 flex-1 text-xs leading-5 text-muted-foreground">
        {project.description}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {project.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-md border border-border bg-muted/30 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
          >
            #{tag}
          </span>
        ))}
      </div>

      <div className="mt-4 h-1 overflow-hidden rounded-full bg-muted">
        <div
          className="nf-bar-in h-full rounded-full"
          style={{
            width: `${project.progress}%`,
            backgroundColor: accent.cssVar,
            animationDelay: `${index * 70}ms`,
          }}
        />
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden
              className="size-2 rounded-full"
              style={{ backgroundColor: accent.cssVar }}
            />
            {project.language}
          </span>
          <span className="inline-flex items-center gap-1">
            <Star className="size-3" />
            {project.stars.toLocaleString("ru-RU")}
          </span>
          <span className="inline-flex items-center gap-1">
            <GitFork className="size-3" />
            {project.forks}
          </span>
        </span>
        <span className={cn("font-medium tabular-nums", accent.text)}>
          {project.progress}%
        </span>
      </div>
    </Link>
  );
}

function ActivityTimeline({
  user,
  items,
  filterKey,
}: {
  user: DemoUser;
  items: DemoUser["activity"];
  filterKey: string;
}) {
  if (!items.length) {
    return (
      <div className="nf-card flex flex-col items-center justify-center gap-2 p-10 text-center">
        <CircleDot className="size-5 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          В этом срезе активности пока пусто.
        </p>
      </div>
    );
  }

  return (
    <ol className="relative space-y-4 before:absolute before:bottom-4 before:left-[17px] before:top-4 before:w-px before:bg-border">
      {items.map((item, index) => {
        const Icon = activityIcons[item.kind];
        const accent = accentClasses[item.accent];
        return (
          <li
            key={`${filterKey}-${item.id}`}
            className="nf-page-in relative flex gap-3"
            style={{ animationDelay: `${index * 45}ms` }}
          >
            <span
              className={cn(
                "relative z-10 flex size-9 shrink-0 items-center justify-center rounded-xl border bg-background",
                accent.chip,
              )}
            >
              <Icon className="size-4" />
            </span>
            <div className="nf-card min-w-0 flex-1 p-4">
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <p className="text-sm font-medium text-foreground">
                  {item.title}
                </p>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {item.time}
                </span>
              </div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {item.detail}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
                <span className="rounded-md border border-border bg-muted/30 px-1.5 py-0.5 font-mono text-foreground/80">
                  @{user.username}
                </span>
                {item.target && (
                  <span
                    className={cn(
                      "rounded-md border px-1.5 py-0.5 font-mono",
                      accent.chip,
                    )}
                  >
                    {item.target}
                  </span>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function ProfileTabs({ user }: { user: DemoUser }) {
  const [active, setActive] = useState<TabId>("overview");
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("all");

  const accent = accentClasses[user.accent];

  const statCards: {
    key: string;
    label: string;
    hint: string;
    value: number;
    icon: typeof CheckCircle2;
    accent: UserAccent;
  }[] = [
    { key: "tasks", label: "Задач закрыто", hint: "в графе проекта", value: user.stats.tasks, icon: CheckCircle2, accent: "cyan" },
    { key: "commits", label: "Коммитов", hint: "связано с узлами", value: user.stats.commits, icon: GitCommitHorizontal, accent: "violet" },
    { key: "reviews", label: "Ревью", hint: "проверено контекстов", value: user.stats.reviews, icon: GitPullRequest, accent: "amber" },
    { key: "ai", label: "AI-прогонов", hint: "капсул и разборов", value: user.stats.aiRuns, icon: Sparkles, accent: "emerald" },
  ];

  const filteredActivity = useMemo(
    () =>
      user.activity.filter((item) =>
        matchesActivity(item.kind, activityFilter),
      ),
    [user.activity, activityFilter],
  );

  const unlockedAchievements = user.achievements.filter(
    (achievement) => achievement.unlocked,
  ).length;

  const ranks = useMemo(
    () =>
      (["week", "month", "year"] as LeaderboardPeriod[]).map((period) => {
        const ranked = rankedByPeriod(period);
        const index = ranked.findIndex(
          (candidate) => candidate.username === user.username,
        );
        return {
          period,
          rank: index === -1 ? null : index + 1,
          score: user.periods[period].score,
          delta: user.periods[period].delta,
          total: ranked.length,
        };
      }),
    [user],
  );

  function onTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const nextIndex =
      event.key === "ArrowRight"
        ? (currentIndex + 1) % tabs.length
        : (currentIndex - 1 + tabs.length) % tabs.length;
    const nextTab = tabs[nextIndex];
    setActive(nextTab.id);
    const element = document.getElementById(
      `profile-tab-${user.username}-${nextTab.id}`,
    );
    element?.focus();
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="Разделы профиля"
        className="nf-no-scrollbar flex gap-1 overflow-x-auto border-b border-border"
      >
        {tabs.map((tab, index) => {
          const selected = active === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              id={`profile-tab-${user.username}-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`profile-panel-${user.username}-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab.id)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
              className={cn(
                "relative inline-flex shrink-0 items-center gap-2 rounded-t-lg px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? "font-medium text-foreground"
                  : "text-muted-foreground hover:bg-muted/40 hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "size-4",
                  selected ? accent.text : "text-muted-foreground/70",
                )}
              />
              {tab.label}
              {selected && (
                <span
                  aria-hidden
                  className="nf-pop absolute inset-x-2 bottom-0 h-0.5 rounded-full"
                  style={{ backgroundColor: accent.cssVar }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div
        key={active}
        id={`profile-panel-${user.username}-${active}`}
        role="tabpanel"
        aria-labelledby={`profile-tab-${user.username}-${active}`}
        className="nf-tab-panel mt-5"
      >
        {active === "overview" && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {statCards.map((stat, index) => {
                const tone = accentClasses[stat.accent];
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.key}
                    className="nf-card nf-shine group p-4"
                    style={{ animationDelay: `${index * 45}ms` }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={cn(
                          "flex size-8 items-center justify-center rounded-lg border",
                          tone.chip,
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span aria-hidden className="flex h-7 items-end gap-[3px]">
                        {[42, 68, 52, 84, 60, 76, 94].map((height, barIndex) => (
                          <span
                            key={barIndex}
                            className={cn(
                              "nf-spark-bar w-[3px] rounded-full",
                              tone.bg,
                            )}
                            style={{
                              height: `${height}%`,
                              animationDelay: `${barIndex * 110}ms`,
                              opacity: 0.55,
                            }}
                          />
                        ))}
                      </span>
                    </div>
                    <p className="mt-4 font-display text-2xl font-semibold text-foreground">
                      <AnimatedNumber value={stat.value} />
                    </p>
                    <p className="mt-1 text-xs font-medium text-foreground/85">
                      {stat.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {stat.hint}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="nf-card p-5 sm:p-6">
              <ContributionHeatmap
                seed={user.contributionSeed}
                intensity={user.contributionIntensity}
                accent={user.accent}
                streak={user.streak}
              />
            </div>

            <div>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
                    Закреплённые проекты
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Избранные репозитории и публичные артефакты
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActive("projects")}
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Все проекты
                  <ArrowRight className="size-3.5" />
                </button>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {user.pinned.map((project, index) => (
                  <ProjectCard
                    key={project.name}
                    project={project}
                    index={index}
                  />
                ))}
              </div>
            </div>

            <div className="grid gap-3 lg:grid-cols-[1.15fr_0.85fr]">
              <section className="nf-card p-5">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-display text-base font-semibold tracking-tight text-foreground">
                    <Activity className="size-4 text-muted-foreground" />
                    Последняя активность
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActive("activity")}
                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Вся лента
                    <ArrowRight className="size-3.5" />
                  </button>
                </div>
                <ActivityTimeline
                  user={user}
                  items={user.activity.slice(0, 4)}
                  filterKey="preview"
                />
              </section>

              <section className="nf-card p-5">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-display text-base font-semibold tracking-tight text-foreground">
                    <Trophy className="size-4 text-accent-amber" />
                    В рейтинге активности
                  </h2>
                  <Link
                    href="/leaderboard"
                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Рейтинг
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>
                <div className="space-y-2">
                  {ranks.map((entry) => (
                    <Link
                      key={entry.period}
                      href="/leaderboard"
                      className="nf-card-interactive flex items-center gap-3 rounded-xl border border-border bg-muted/20 p-3"
                    >
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-semibold",
                          entry.rank && entry.rank <= 3
                            ? "border-accent-amber/25 bg-accent-amber/10 text-accent-amber"
                            : "border-border bg-card text-muted-foreground",
                        )}
                      >
                        #{entry.rank ?? "—"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-foreground">
                          {periodLabels[entry.period]}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {entry.rank ? `место ${entry.rank} из ${entry.total}` : "вне рейтинга"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-sm font-semibold tabular-nums text-foreground">
                          <AnimatedNumber value={entry.score} />
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          очков
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
                <div className="mt-4 rounded-xl border border-border bg-muted/20 p-3 text-[11px] leading-5 text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {directionLabels[user.direction]}
                  </span>{" "}
                  · профиль собрал {user.stats.views.toLocaleString("ru-RU")}{" "}
                  просмотров. Очки растут за задачи, коммиты, ревью и AI-прогоны.
                </div>
              </section>
            </div>
          </div>
        )}

        {active === "projects" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
                  Проекты и артефакты
                </h2>
                <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                  Каждый проект связан с задачами, коммитами и документами в
                  графе — прогресс считается по реальным доказательствам.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium", accent.chip)}>
                  <FolderGit2 className="size-3.5" />
                  {user.pinned.length} закреплено
                </span>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {user.pinned.map((project, index) => (
                <ProjectCard
                  key={project.name}
                  project={project}
                  index={index}
                />
              ))}
            </div>
            <div className="nf-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-medium text-foreground">
                  Как собрать такое портфолио?
                </h3>
                <p className="mt-1 max-w-xl text-xs leading-5 text-muted-foreground">
                  Portfolio Forge берёт завершённые задачи, коммиты и документы,
                  а вы проверяете каждый тезис по графу.
                </p>
              </div>
              <Button asChild variant="secondary" className="rounded-xl">
                <Link href="/portfolio">
                  Открыть Portfolio Forge
                  <ArrowUpRight />
                </Link>
              </Button>
            </div>
          </div>
        )}

        {active === "activity" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
                  Лента активности
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Задачи, коммиты, ревью, AI-прогоны и публикации
                </p>
              </div>
              <div className="nf-no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-muted/25 p-1">
                {activityFilters.map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setActivityFilter(filter.id)}
                    aria-pressed={activityFilter === filter.id}
                    className={cn(
                      "shrink-0 rounded-lg px-2.5 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      activityFilter === filter.id
                        ? "bg-card font-medium text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>
            <ActivityTimeline
              user={user}
              items={filteredActivity}
              filterKey={activityFilter}
            />
          </div>
        )}

        {active === "achievements" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
                  Достижения
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Открыто {unlockedAchievements} из {user.achievements.length} —
                  за реальный вклад в граф
                </p>
              </div>
              <div className="flex gap-1.5">
                {user.achievements.map((achievement) => {
                  const Icon = achievementIcons[achievement.icon];
                  const tone = accentClasses[achievement.accent];
                  return (
                    <span
                      key={achievement.id}
                      title={achievement.title}
                      className={cn(
                        "flex size-8 items-center justify-center rounded-lg border",
                        achievement.unlocked
                          ? tone.chip
                          : "border-border bg-muted/30 text-muted-foreground/50",
                      )}
                    >
                      {achievement.unlocked ? (
                        <Icon className="size-3.5" />
                      ) : (
                        <LockKeyhole className="size-3.5" />
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {user.achievements.map((achievement, index) => {
                const Icon = achievementIcons[achievement.icon];
                const tone = accentClasses[achievement.accent];
                return (
                  <article
                    key={achievement.id}
                    className={cn(
                      "nf-card nf-shine relative overflow-hidden p-4",
                      !achievement.unlocked && "opacity-80",
                    )}
                    style={{ animationDelay: `${index * 45}ms` }}
                  >
                    {achievement.unlocked && (
                      <div
                        aria-hidden
                        className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full blur-2xl"
                        style={{
                          backgroundColor: `color-mix(in oklab, ${tone.cssVar} 22%, transparent)`,
                        }}
                      />
                    )}
                    <div className="relative flex items-start gap-3">
                      <span
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-xl border",
                          achievement.unlocked
                            ? tone.chip
                            : "border-border bg-muted/40 text-muted-foreground/60",
                        )}
                      >
                        {achievement.unlocked ? (
                          <Icon className="size-5" />
                        ) : (
                          <LockKeyhole className="size-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-medium text-foreground">
                            {achievement.title}
                          </h3>
                          {achievement.unlocked ? (
                            <span className="inline-flex items-center gap-1 text-[10px] text-accent-emerald">
                              <CheckCircle2 className="size-3" />
                              получено
                            </span>
                          ) : (
                            <span className="text-[10px] text-muted-foreground">
                              в процессе
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                          {achievement.description}
                        </p>
                        {achievement.unlocked ? (
                          <p className="mt-2 text-[10px] text-muted-foreground/80">
                            {achievement.unlockedAt}
                          </p>
                        ) : (
                          <div className="mt-3 space-y-1.5">
                            <Progress
                              value={achievement.progress ?? 0}
                              className="h-1"
                              barClassName="bg-accent-amber"
                            />
                            <p className="text-[10px] text-muted-foreground">
                              {achievement.requirement ??
                                `${achievement.progress ?? 0}%`}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
