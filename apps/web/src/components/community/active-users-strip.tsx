import Link from "next/link";
import { ArrowRight, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import { demoUsers, rankedByPeriod } from "@/lib/demo/users";
import { cn } from "@/lib/utils";
import { accentClasses } from "./accent";
import { AnimatedNumber } from "./animated-number";
import { UserAvatar } from "./user-avatar";

export function ActiveUsersStrip() {
  const top = rankedByPeriod("week", demoUsers).slice(0, 3);

  return (
    <section className="nf-card relative overflow-hidden p-4 sm:p-5">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 nf-nebula opacity-[0.12]"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Trophy className="size-4 text-accent-amber" />
          Самые активные на этой неделе
        </h2>
        <Link
          href="/leaderboard"
          className="inline-flex items-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
        >
          Весь рейтинг
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      <div className="relative mt-4 grid gap-3 sm:grid-cols-3">
        {top.map((user, index) => {
          const accent = accentClasses[user.accent];
          const stats = user.periods.week;
          return (
            <Link
              key={user.username}
              href={`/u/${user.username}`}
              className="nf-card-interactive group flex items-center gap-3 rounded-xl border border-border bg-card/50 p-3"
            >
              <span
                className={cn(
                  "w-5 shrink-0 font-mono text-[11px] font-semibold tabular-nums",
                  index === 0 ? "text-accent-amber" : "text-muted-foreground",
                )}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <UserAvatar user={user} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground transition-colors group-hover:text-primary">
                  {user.name}
                </p>
                <p className={cn("truncate text-[10px]", accent.text)}>
                  {user.role}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-display text-sm font-semibold tabular-nums text-foreground">
                  <AnimatedNumber value={stats.score} duration={800} />
                </p>
                <p
                  className={cn(
                    "inline-flex items-center gap-1 text-[10px] tabular-nums",
                    stats.delta >= 0
                      ? "text-accent-emerald"
                      : "text-accent-rose",
                  )}
                >
                  {stats.delta >= 0 ? (
                    <TrendingUp className="size-2.5" />
                  ) : (
                    <TrendingDown className="size-2.5" />
                  )}
                  {stats.delta >= 0 ? "+" : ""}
                  {stats.delta.toFixed(1)}%
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
