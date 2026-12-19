"use client";

import { ArrowRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";

const links = [
  ["#product", "Продукт"],
  ["#features", "Возможности"],
  ["#how", "Как это работает"],
  ["/u", "Люди"],
  ["/leaderboard", "Рейтинг"],
  ["/why", "Почему мы"],
];

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <nav aria-label="Основная навигация" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-5 text-sm sm:px-6">
        <Logo brand />
        <div className="hidden gap-6 text-muted-foreground lg:flex">
          {links.map(([href, label]) => <Link key={href} href={href} className="transition-colors hover:text-foreground">{label}</Link>)}
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost" size="sm" className="hidden lg:inline-flex">
            <Link href="/login">Войти</Link>
          </Button>
          <Button asChild size="sm" className="nf-glow">
            <Link href="/onboarding">
              Начать <ArrowRight aria-hidden className="size-4" />
            </Link>
          </Button>
          <div
            className="lg:hidden"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setOpen(false);
                trigger.current?.focus();
              }
            }}
          >
            <button ref={trigger} type="button" aria-label={open ? "Закрыть меню" : "Открыть меню"} aria-expanded={open} aria-controls="landing-menu" className="grid size-9 place-items-center rounded-lg hover:bg-muted" onClick={() => setOpen(!open)}>
              {open ? <X aria-hidden size={18} /> : <Menu aria-hidden size={18} />}
            </button>
            <div id="landing-menu" hidden={!open} className="nf-glow nf-card absolute inset-x-3 top-full p-2 shadow-lg">
              {[...links, ["/login", "Войти"]].map(([href, label]) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} className="block rounded-xl p-3 hover:bg-muted">{label}</Link>
              ))}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
