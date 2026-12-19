import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Главная" },
  { href: "/why", label: "Почему мы" },
  { href: "/u", label: "Люди" },
  { href: "/leaderboard", label: "Рейтинг" },
  { href: "/portfolio/demo", label: "Демо-портфолио" },
] as const;

export type SiteNavHref = (typeof links)[number]["href"];

export function SiteHeader({
  active,
  action,
  className,
}: {
  active?: SiteNavHref;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl",
        className,
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-6">
        <Logo brand />

        <nav
          aria-label="Основная навигация"
          className="hidden items-center gap-5 text-sm text-muted-foreground lg:flex xl:gap-6"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active === link.href ? "page" : undefined}
              className={cn(
                "transition-colors hover:text-foreground",
                active === link.href &&
                  "relative font-medium text-foreground before:absolute before:-left-3 before:top-1/2 before:size-1 before:-translate-y-1/2 before:rounded-full before:bg-accent-ink",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          {action ?? (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link href="/login">Войти</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">
                  Создать аккаунт
                  <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>

      <nav
        aria-label="Быстрая навигация"
        className="nf-no-scrollbar flex items-center gap-1 overflow-x-auto border-t border-border px-4 py-2 text-xs text-muted-foreground sm:px-6 lg:hidden"
      >
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active === link.href ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-lg px-2.5 py-1 transition-colors hover:bg-surface-hover hover:text-foreground",
              active === link.href && "bg-surface-2 font-medium text-foreground",
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
