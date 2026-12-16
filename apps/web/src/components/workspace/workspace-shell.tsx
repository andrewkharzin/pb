"use client";

import {
  ArrowRight,
  BriefcaseBusiness,
  ChevronDown,
  Columns3,
  Command,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  Search,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { signOutAction } from "@/lib/auth/actions";
import { demoProject } from "@/lib/demo/data";
import type { DemoPerson } from "@/lib/demo/data";
import { cn } from "@/lib/utils";

const primaryNav = [
  {
    href: "/dashboard",
    label: "Обзор",
    hint: "Пульт проекта",
    icon: LayoutDashboard,
  },
  {
    href: "/board",
    label: "Канбан",
    hint: "Задачи и guardrails",
    icon: Columns3,
    badge: "3",
  },
  {
    href: "/graph",
    label: "Граф",
    hint: "Контекст и связи",
    icon: Network,
  },
  {
    href: "/brain",
    label: "AI-диспетчер",
    hint: "Капсулы и прогоны",
    icon: Sparkles,
    badge: "AI",
  },
  {
    href: "/portfolio",
    label: "Portfolio Forge",
    hint: "Из доказательств",
    icon: BriefcaseBusiness,
  },
  {
    href: "/integrations",
    label: "Git-интеграции",
    hint: "Gitea и вебхуки",
    icon: GitBranch,
  },
];

const secondaryNav = [
  {
    href: "/why",
    label: "Почему Project Brain",
    hint: "Отличия от трекеров",
    icon: Target,
  },
];

const allNav = [...primaryNav, ...secondaryNav];

type WorkspaceShellProps = {
  children: React.ReactNode;
  user: DemoPerson & { email: string; username?: string };
  demoMode: boolean;
};

export function WorkspaceShell({
  children,
  user,
  demoMode,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");

  const activeItem =
    allNav.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    ) ?? primaryNav[0];

  const filteredNav = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return allNav;

    return allNav.filter((item) =>
      `${item.label} ${item.hint}`.toLowerCase().includes(normalized),
    );
  }, [query]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setPaletteOpen((current) => !current);
      }

      if (event.key === "Escape") {
        setPaletteOpen(false);
        setSidebarOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-[#05070c] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(34,211,238,0.1),transparent_32%),radial-gradient(circle_at_88%_8%,rgba(139,92,246,0.1),transparent_28%),radial-gradient(circle_at_60%_100%,rgba(14,165,233,0.06),transparent_35%)]" />

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Закрыть меню"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-white/[0.07] bg-[#070b13]/95 backdrop-blur-xl transition-transform duration-300 lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/[0.07] px-5">
          <Logo />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Закрыть меню"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="px-3 pt-4">
          <Link
            href="/dashboard"
            className="group flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 transition hover:border-cyan-400/20 hover:bg-white/[0.04]"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400/20 to-violet-500/20 font-mono text-xs font-bold text-cyan-200">
              {demoProject.key}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-white">
                {demoProject.name}
              </span>
              <span className="block truncate text-[11px] text-slate-500">
                {demoProject.sprint}
              </span>
            </span>
            <ChevronDown className="size-4 text-slate-600 transition group-hover:text-slate-300" />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
            Рабочее пространство
          </p>
          <div className="space-y-1">
            {primaryNav.map(({ href, label, icon: Icon, badge }) => {
              const active =
                pathname === href || pathname.startsWith(`${href}/`);

              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                    active
                      ? "bg-cyan-400/10 text-white shadow-[inset_0_0_0_1px_rgba(34,211,238,0.16)]"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-100",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4 shrink-0",
                      active
                        ? "text-cyan-300"
                        : "text-slate-500 group-hover:text-slate-300",
                    )}
                  />
                  <span className="flex-1">{label}</span>
                  {badge && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[9px] font-semibold",
                        badge === "AI"
                          ? "bg-violet-400/15 text-violet-200"
                          : "bg-rose-400/15 text-rose-200",
                      )}
                    >
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <p className="px-2 pb-2 pt-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
            Продукт
          </p>
          <div className="space-y-1">
            {secondaryNav.map(({ href, label, icon: Icon }) => {
              const active =
                pathname === href || pathname.startsWith(`${href}/`);

              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                    active
                      ? "bg-white/[0.06] text-white"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-100",
                  )}
                >
                  <Icon className="size-4 shrink-0 text-slate-500 group-hover:text-slate-300" />
                  {label}
                </Link>
              );
            })}
          </div>

          <div className="mt-6 rounded-xl border border-violet-400/15 bg-gradient-to-br from-violet-500/10 to-cyan-400/5 p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-medium text-violet-200">
              <Sparkles className="size-3.5" />
              Context OS
            </div>
            <p className="mt-2 text-[11px] leading-5 text-slate-400">
              AI видит подграф задачи, а не только карточку. Это и есть главное
              отличие.
            </p>
            <Link
              href="/why"
              className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-cyan-300 hover:text-cyan-200"
            >
              Смотреть отличия
              <ArrowRight className="size-3" />
            </Link>
          </div>
        </nav>

        <div className="border-t border-white/[0.07] p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <Avatar person={user} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-white">
                {user.name}
              </p>
              <p className="truncate text-[10px] text-slate-500">{user.email}</p>
            </div>
            {demoMode ? (
              <Link
                href="/login"
                className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white/5 hover:text-white"
                title="Войти в аккаунт"
              >
                <ArrowRight className="size-4" />
              </Link>
            ) : (
              <form action={signOutAction}>
                <button
                  type="submit"
                  title="Выйти"
                  className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white/5 hover:text-white"
                >
                  <LogOut className="size-4" />
                </button>
              </form>
            )}
          </div>
          {demoMode && (
            <div className="mt-1 flex items-center gap-2 rounded-lg border border-amber-400/15 bg-amber-400/[0.06] px-2.5 py-1.5 text-[10px] text-amber-200/80">
              <span className="size-1.5 rounded-full bg-amber-300" />
              Demo-режим без Supabase
            </div>
          )}
        </div>
      </aside>

      <div className="relative lg:pl-[272px]">
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#05070c]/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 w-full max-w-[1500px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition hover:bg-white/5 lg:hidden"
                aria-label="Открыть меню"
              >
                <Menu className="size-4" />
              </button>
              <div className="hidden min-w-0 items-center gap-2 text-xs text-slate-500 sm:flex">
                <span className="font-mono text-[10px] text-slate-600">
                  {demoProject.key}
                </span>
                <span className="text-slate-700">/</span>
                <span className="truncate text-slate-300">
                  {activeItem.label}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 text-xs text-slate-400 transition hover:border-white/20 hover:bg-white/5 hover:text-white"
              >
                <Search className="size-3.5" />
                <span className="hidden sm:inline">Найти или перейти</span>
                <kbd className="ml-1 hidden items-center gap-0.5 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-slate-500 sm:flex">
                  <Command className="size-2.5" />K
                </kbd>
              </button>
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] text-emerald-200 md:flex">
                <span className="size-1.5 rounded-full bg-emerald-300" />
                Guardrails ON
              </span>
              <Avatar person={user} size="sm" className="sm:hidden" />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>

      {paletteOpen && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm">
          <button
            type="button"
            aria-label="Закрыть поиск"
            className="absolute inset-0"
            onClick={() => setPaletteOpen(false)}
          />
          <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#0a0f18] shadow-[0_40px_120px_-20px_rgba(0,0,0,1)]">
            <div className="flex items-center gap-3 border-b border-white/10 px-4">
              <Search className="size-4 text-slate-500" />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Перейти к странице или фиче…"
                className="h-14 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-600"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="rounded-md border border-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-500"
              >
                ESC
              </button>
            </div>
            <div className="max-h-[50vh] overflow-y-auto p-2">
              {filteredNav.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-slate-500">
                  Ничего не найдено
                </p>
              ) : (
                filteredNav.map(({ href, label, hint, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => {
                      setPaletteOpen(false);
                      setQuery("");
                    }}
                    className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-white/[0.05]"
                  >
                    <span className="flex size-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03]">
                      <Icon className="size-4 text-cyan-300" />
                    </span>
                    <span className="flex-1">
                      <span className="block text-sm text-slate-200 group-hover:text-white">
                        {label}
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        {hint}
                      </span>
                    </span>
                    <ArrowRight className="size-3.5 text-slate-600 group-hover:text-slate-300" />
                  </Link>
                ))
              )}
            </div>
            <div className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 text-[10px] text-slate-600">
              <span>Project Brain command palette</span>
              <span>⌘K — открыть · ESC — закрыть</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
