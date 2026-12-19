"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  Flame,
  FolderGit2,
  Search,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  demoUsers,
  directionLabels,
  rankedByPeriod,
  type DemoUser,
  type UserDirection,
} from "@/lib/demo/users";
import { cn } from "@/lib/utils";
import { accentClasses } from "./accent";
import { FollowButton, FollowerCount } from "./follow-button";
import { UserAvatar } from "./user-avatar";

const directions: { id: UserDirection | "all"; label: string }[] = [
  { id: "all", label: "Все" },
  { id: "engineering", label: "Инженерия" },
  { id: "design", label: "Дизайн" },
  { id: "ai", label: "AI и данные" },
  { id: "platform", label: "Платформа" },
  { id: "quality", label: "Качество" },
];

export function UserDirectory({ users = demoUsers }: { users?: DemoUser[] }) {
  const [direction, setDirection] = useState<UserDirection | "all">("all");
  const [query, setQuery] = useState("");

  const rankByUser = useMemo(() => {
    const ranked = rankedByPeriod("week", users);
    return new Map(ranked.map((user, index) => [user.username, index + 1]));
  }, [users]);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return users
      .filter(
        (user) => direction === "all" || user.direction === direction,
      )
      .filter((user) => {
        if (!normalizedQuery) return true;
        return [user.name, user.username, user.role, user.company, ...user.skills]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);
      })
      .sort(
        (a, b) =>
          (rankByUser.get(a.username) ?? 99) - (rankByUser.get(b.username) ?? 99),
      );
  }, [users, direction, normalizedQuery, rankByUser]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Направления участников"
          className="nf-no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-muted/25 p-1"
        >
          {directions.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={direction === item.id}
              onClick={() => setDirection(item.id)}
              className={cn(
                "shrink-0 rounded-lg px-3 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                direction === item.id
                  ? "bg-card font-medium text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              inputMode="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Имя, роль или навык…"
              aria-label="Поиск участников"
              className="h-9 w-full rounded-xl border border-border bg-background/70 pl-9 pr-8 text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            />
            {query && (
              <button
                type="button"
                aria-label="Очистить поиск"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
          <span className="hidden shrink-0 items-center gap-1.5 text-[11px] text-muted-foreground sm:inline-flex">
            <Users className="size-3.5" />
            {filtered.length}
          </span>
        </div>
      </div>

      {!filtered.length ? (
        <div className="nf-card flex flex-col items-center justify-center gap-3 p-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-xl border border-border bg-muted/30">
            <Search className="size-5 text-muted-foreground" />
          </span>
          <div>
            <p className="text-sm font-medium text-foreground">
              Участники не найдены
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Измените запрос или выберите другое направление.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setDirection("all");
            }}
            className="text-xs font-medium text-accent-cyan transition-opacity hover:opacity-80"
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((user, index) => {
            const accent = accentClasses[user.accent];
            const rank = rankByUser.get(user.username);
            return (
              <article
                key={`${direction}-${user.username}`}
                className="nf-page-in nf-card nf-card-interactive nf-shine flex flex-col overflow-hidden rounded-2xl bg-card/60"
                style={{ animationDelay: `${Math.min(index * 45, 300)}ms` }}
              >
                <div
                  className="relative h-20 overflow-hidden border-b border-border"
                  style={{
                    backgroundImage: `radial-gradient(100% 160% at 15% 0%, color-mix(in oklab, ${accent.cssVar} 28%, transparent), transparent 62%), radial-gradient(90% 130% at 88% 0%, color-mix(in oklab, var(--accent-violet) 18%, transparent), transparent 64%)`,
                  }}
                >
                  <div aria-hidden className="absolute inset-0 nf-grid opacity-50" />
                  {rank && (
                    <span className="absolute right-3 top-3 rounded-full border border-border bg-background/70 px-2 py-0.5 font-mono text-[10px] font-medium text-foreground backdrop-blur-md">
                      #{rank} за неделю
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5 pt-0">
                  <div className="-mt-7 w-fit rounded-full bg-card p-1">
                    <UserAvatar user={user} size="lg" online />
                  </div>

                  <div className="mt-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="flex items-center gap-1.5 font-display text-base font-semibold tracking-tight text-foreground">
                        <span className="truncate">{user.name}</span>
                        {user.verified && (
                          <BadgeCheck className="size-4 shrink-0 text-accent-cyan" />
                        )}
                      </h3>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                        @{user.username}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                        accent.chip,
                      )}
                    >
                      {directionLabels[user.direction]}
                    </span>
                  </div>

                  <p className={cn("mt-2 text-xs", accent.text)}>{user.role}</p>

                  <p className="mt-3 line-clamp-2 text-xs leading-5 text-muted-foreground">
                    {user.headline}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {user.skills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-border bg-muted/30 px-1.5 py-0.5 text-[10px] text-foreground/80"
                      >
                        {skill}
                      </span>
                    ))}
                    {user.skills.length > 3 && (
                      <span className="rounded-md px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        +{user.skills.length - 3}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="font-medium text-foreground/90">
                        <FollowerCount
                          username={user.username}
                          base={user.followers}
                          format="compact"
                        />
                      </span>
                      подписчиков
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <FolderGit2 className="size-3.5" />
                      {user.stats.projects} проектов
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Flame className="size-3.5 text-accent-amber" />
                      {user.streak.current}{" "}
                      {user.streak.current % 10 === 1 &&
                      user.streak.current % 100 !== 11
                        ? "день"
                        : "дн."}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-2 pt-1">
                    <Button
                      asChild
                      variant="secondary"
                      size="sm"
                      className="flex-1 rounded-xl"
                    >
                      <Link href={`/u/${user.username}`}>
                        Профиль
                        <ArrowUpRight />
                      </Link>
                    </Button>
                    <FollowButton
                      username={user.username}
                      size="sm"
                      className="flex-1"
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
