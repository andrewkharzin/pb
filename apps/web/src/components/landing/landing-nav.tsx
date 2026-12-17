"use client";

import { ArrowRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const links = [
  ["#product", "Продукт"],
  ["#features", "Возможности"],
  ["#how", "Как это работает"],
  ["/why", "Почему мы"],
];

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/75 saturate-[180%] backdrop-blur-xl">
      <nav aria-label="Основная навигация" className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-2 px-4 text-sm sm:px-6">
        <Logo brand />
        <div className="hidden gap-6 text-muted-foreground lg:flex">
          {links.map(([href, label]) => <Link key={href} href={href} className="hover:text-foreground">{label}</Link>)}
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <ThemeToggle />
          <Link href="/login" className="hidden hover:underline lg:block">Войти</Link>
          <Link href="/onboarding" className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 font-semibold text-primary-foreground">
            Начать <ArrowRight aria-hidden className="size-4" />
          </Link>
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
            <div id="landing-menu" hidden={!open} className="nf-glow absolute inset-x-3 top-full rounded-2xl border bg-card p-2">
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
