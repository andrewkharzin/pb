import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles, Trophy } from "lucide-react";
import { UserDirectory } from "@/components/community/user-directory";
import { SiteShell } from "@/components/site/site-shell";
import { Button } from "@/components/ui/button";
import { demoUsers } from "@/lib/demo/users";

export const metadata: Metadata = {
  title: "Люди",
  description:
    "Публичные профили участников NodiFly: проекты, вклад в граф, достижения и портфолио из доказательств.",
};

export default function UsersDirectoryPage() {
  return (
    <SiteShell active="/u">
      <section className="relative border-b border-border/60">
        <div className="nf-container py-14 sm:py-20">
          <p className="nf-eyebrow">Люди · {demoUsers.length} участников</p>
          <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="max-w-3xl text-balance font-display text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Люди, которые строят{" "}
                <span className="nf-brand-gradient">контекст.</span>
              </h1>
              <p className="mt-6 max-w-2xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                Публичные профили участников: закреплённые проекты, график
                вклада, достижения и портфолио, собранное из реальных
                доказательств графа.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button asChild className="nf-glow rounded-xl">
                <Link href="/leaderboard">
                  <Trophy />
                  Рейтинг активности
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline" className="rounded-xl">
                <Link href="/portfolio/demo">
                  <Sparkles />
                  Демо-портфолио
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-label="Список участников"
        className="nf-container py-10 sm:py-14"
      >
        <UserDirectory users={demoUsers} />
      </section>
    </SiteShell>
  );
}
