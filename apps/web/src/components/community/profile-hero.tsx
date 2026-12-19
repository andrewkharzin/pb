import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  Mail,
  MapPin,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  buildContributions,
  contributionTotal,
  getDemoUserRank,
  type DemoUser,
} from "@/lib/demo/users";
import { FollowButton, FollowerCount } from "./follow-button";
import { ShareProfileButton } from "./share-profile-button";
import { UserAvatar } from "./user-avatar";

export function ProfileHero({ user }: { user: DemoUser }) {
  const rank = getDemoUserRank(user.username, "week");
  const total = contributionTotal(
    buildContributions(user.contributionSeed, user.contributionIntensity),
  );

  return (
    <section className="nf-card overflow-hidden rounded-xl bg-card">
      <div className="relative h-32 overflow-hidden border-b border-border bg-surface-2 sm:h-40">
        <div aria-hidden className="absolute inset-0 nf-blueprint opacity-[0.05]" />
        <div aria-hidden className="absolute inset-0 nf-grid opacity-[0.4]" />

        <div className="absolute right-4 top-4 flex flex-wrap items-center justify-end gap-2 sm:right-6 sm:top-5">
          {rank && (
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/70 px-3 py-1 text-[11px] font-medium text-foreground backdrop-blur-md transition-colors hover:bg-background"
            >
              <Trophy className="size-3.5 text-accent-amber" />
              #{rank} за неделю
            </Link>
          )}
        </div>
      </div>

      <div className="px-5 pb-5 sm:px-7 sm:pb-6">
        <div className="-mt-10 flex flex-col gap-4 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="w-fit rounded-xl border border-border bg-background p-1">
              <UserAvatar user={user} size="xl" online />
            </div>
            <div className="min-w-0 pb-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
                  {user.name}
                </h1>
                {user.verified && (
                  <BadgeCheck
                    aria-label="Подтверждённый участник"
                    className="size-5 text-accent-ink"
                  />
                )}
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-2 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-accent-emerald" />
                  {user.accent === "violet" ? "Pro" : "Verified"}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                <span className="font-mono text-foreground/80">
                  @{user.username}
                </span>
                <span className="mx-2 text-muted-foreground/40">·</span>
                <span className="text-foreground/85">{user.role}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FollowButton username={user.username} />
            <ShareProfileButton username={user.username} />
            {user.portfolioSlug && (
              <Button asChild variant="outline" className="rounded-lg">
                <Link href={`/portfolio/demo/${user.portfolioSlug}`}>
                  Портфолио
                  <ArrowUpRight />
                </Link>
              </Button>
            )}
          </div>
        </div>

        <p className="mt-5 max-w-3xl text-[15px] leading-7 text-foreground/80">
          {user.headline}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-3.5 text-muted-foreground/70" />
            {user.location}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="size-3.5 text-muted-foreground/70" />
            {user.company}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5 text-muted-foreground/70" />
            На NodiFly с {user.joined}
          </span>
          <a
            href={`mailto:${user.email}`}
            className="inline-flex items-center gap-1.5 font-mono transition-colors hover:text-foreground"
          >
            <Mail className="size-3.5 text-muted-foreground/70" />
            {user.email}
          </a>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
          <div className="bg-card px-4 py-3">
            <dt className="text-[11px] text-muted-foreground">Подписчиков</dt>
            <dd className="mt-1 font-display text-xl font-medium tabular-nums text-foreground">
              <FollowerCount username={user.username} base={user.followers} />
            </dd>
          </div>
          <div className="bg-card px-4 py-3">
            <dt className="text-[11px] text-muted-foreground">Подписки</dt>
            <dd className="mt-1 font-display text-xl font-medium tabular-nums text-foreground">
              {user.following.toLocaleString("ru-RU")}
            </dd>
          </div>
          <div className="bg-card px-4 py-3">
            <dt className="text-[11px] text-muted-foreground">Проектов</dt>
            <dd className="mt-1 font-display text-xl font-medium tabular-nums text-foreground">
              {user.stats.projects}
            </dd>
          </div>
          <div className="bg-card px-4 py-3">
            <dt className="text-[11px] text-muted-foreground">Вклад за год</dt>
            <dd className="mt-1 font-display text-xl font-medium tabular-nums text-foreground">
              {total.toLocaleString("ru-RU")}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
