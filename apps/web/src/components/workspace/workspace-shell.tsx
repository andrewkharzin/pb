"use client";

import {
  ArrowRight,
  BriefcaseBusiness,
  ChevronsUpDown,
  Columns3,
  GitBranch,
  GitFork,
  ShieldCheck,
  Bot,
  Gem,
  LayoutDashboard,
  LogIn,
  LogOut,
  ChartGantt,
  Map as MapIcon,
  Network,
  PanelLeftIcon,
  Radio,
  Rocket,
  Search,
  Sparkles,
  Target,
  Trophy,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { DeployGate, openDeployGate } from "@/components/onboarding/deploy-gate";
import { Button } from "@/components/ui/button";
import { OnboardingGate } from "@/components/onboarding/onboarding-gate";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { signOutAction } from "@/lib/auth/actions";
import { demoProject } from "@/lib/demo/data";
import type { DemoPerson } from "@/lib/demo/data";
import { useOnboarding } from "@/lib/onboarding/store";
import { cn } from "@/lib/utils";

const primaryNav = [
  {
    href: "/dashboard",
    label: "Обзор",
    hint: "Пульт проекта",
    icon: LayoutDashboard,
  },
  { href: "/value", label: "Ценность", hint: "Деньги и репутация", icon: Gem },
  {
    href: "/onboarding",
    label: "Сборка проекта",
    hint: "Опишите идею",
    icon: Sparkles,
    badge: "new",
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
    href: "/map",
    label: "Карта проекта",
    hint: "Атлас и симулятор удара",
    icon: MapIcon,
    badge: "new",
  },
  {
    href: "/pulse",
    label: "Пульс",
    hint: "Нити, решения, круги",
    icon: Radio,
    badge: "new",
  },
  {
    href: "/timeline",
    label: "Таймлайн",
    hint: "Сроки и зависимости",
    icon: ChartGantt,
  },
  {
    href: "/brain",
    label: "AI-диспетчер",
    hint: "Капсулы и прогоны",
    icon: Sparkles,
    badge: "AI",
  },
  { href: "/agents", label: "AI-агенты", hint: "Правами и журналом", icon: Bot },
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
  { href: "/import", label: "Импорт проекта", hint: "Идея · репозиторий · ссылка", icon: GitFork },
  { href: "/audit", label: "Проверка проекта", hint: "Недоделки и уязвимости", icon: ShieldCheck },
];

const secondaryNav = [
  {
    href: "/u",
    label: "Люди",
    hint: "Публичные профили",
    icon: Users,
  },
  {
    href: "/leaderboard",
    label: "Рейтинг активности",
    hint: "Самые активные",
    icon: Trophy,
  },
  {
    href: "/why",
    label: "Почему NodiFly",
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

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function WorkspaceShell({
  children,
  user,
  demoMode,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const activeItem =
    allNav.find((item) => isActivePath(pathname, item.href)) ?? primaryNav[0];

  return (
    <SidebarProvider>
      <AppSidebar user={user} demoMode={demoMode} />
      <SidebarInset className="min-w-0 bg-background">
        <WorkspaceHeader activeLabel={activeItem.label} user={user} />
        <div data-view={pathname} className={cn(
          "mx-auto w-full min-w-0 max-w-[1400px] flex-1 wrap-anywhere px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-8 sm:pb-[max(2rem,env(safe-area-inset-bottom))] lg:px-8",
          primaryNav.some(({ href }) => href === pathname && href !== "/onboarding") && "nf-workspace",
        )}>
          {children}
        </div>
      </SidebarInset>
      <CommandMenu />
      <DeployGate />
      <OnboardingGate />
    </SidebarProvider>
  );
}

function AppSidebar({
  user,
  demoMode,
}: {
  user: DemoPerson & { email: string; username?: string };
  demoMode: boolean;
}) {
  const pathname = usePathname();
  const { state, isMobile } = useSidebar();
  const { plan } = useOnboarding();
  const collapsed = state === "collapsed" && !isMobile;

  const projectKey = plan?.project.key ?? demoProject.key;
  const projectName = plan?.project.name ?? demoProject.name;
  const projectSprint = plan?.project.sprint ?? demoProject.sprint;

  return (
    <Sidebar variant="sidebar" collapsible="icon">
      <SidebarHeader className="gap-2">
        <div
          className={cn(
            "flex items-center gap-2 pt-0.5",
            collapsed ? "justify-center" : "justify-between px-1",
          )}
        >
          <Logo
            brand
            compact={collapsed}
            href="/dashboard"
            className="min-w-0"
          />
          {!collapsed && (
            <span className="rounded-md border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground tabular-nums">
              v0.1
            </span>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                "group/project flex w-full items-center gap-2.5 rounded-lg border border-border bg-card px-2 py-2 text-left transition-colors hover:bg-card [&>svg]:shrink-0",
                collapsed && "justify-center px-0",
              )}
            >
              <span className="flex size-7 items-center justify-center rounded-md border border-border bg-surface-2 font-mono text-[10px] font-medium text-foreground">
                {projectKey}
              </span>
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-foreground">
                      {projectName}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {projectSprint}
                    </span>
                  </span>
                  <ChevronsUpDown className="size-3.5 text-muted-foreground" />
                </>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            sideOffset={6}
            className="w-[--radix-dropdown-menu-trigger-width] min-w-60"
          >
            <DropdownMenuLabel className="text-[11px] font-normal text-muted-foreground">
              Проект
            </DropdownMenuLabel>
            <DropdownMenuItem>
              <span className="flex size-5 items-center justify-center rounded border border-border bg-surface-2 font-mono text-[9px] font-medium text-foreground">
                {projectKey}
              </span>
              {projectName}
              <span className="ml-auto size-1.5 rounded-full bg-accent-emerald" />
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/integrations">
                <GitBranch />
                Подключить репозиторий
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/onboarding">
                <Sparkles />
                Собрать новый проект
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/dashboard">
                <LayoutDashboard />
                Сменить проект
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70">
            Рабочее пространство
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {primaryNav.map((item) => {
                const active = isActivePath(pathname, item.href);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.label}
                      className={cn(
                        "h-8 gap-2.5",
                        active &&
                          "bg-surface-2 text-foreground hover:bg-surface-2",
                      )}
                    >
                      <Link href={item.href}>
                        <item.icon
                          className={cn(
                            active ? "text-foreground" : "text-muted-foreground",
                          )}
                        />
                        <span className="flex-1">{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                    {item.badge && (
                      <SidebarMenuBadge
                        className={cn(
                          "h-4 min-w-4 rounded px-1 text-[9px] font-medium",
                          item.badge === "AI"
                            ? "bg-surface-2 text-muted-foreground"
                            : item.badge === "new"
                              ? "bg-surface-2 text-foreground lowercase"
                              : "bg-accent-rose/15 text-accent-rose",
                        )}
                      >
                        {item.badge}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70">
            Продукт
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {secondaryNav.map((item) => {
                const active = isActivePath(pathname, item.href);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.label}
                      className="h-8 gap-2.5"
                    >
                      <Link href={item.href}>
                        <item.icon
                          className={cn(
                            active
                              ? "text-foreground"
                              : "text-muted-foreground",
                          )}
                        />
                        <span className="flex-1">{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {!collapsed && (
          <SidebarGroup className="mt-auto">
            <div className="rounded-lg border border-border bg-surface-2 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Sparkles className="size-3.5" />
                Context OS
              </div>
              <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">
                AI видит подграф задачи, а не только карточку — это главное
                отличие.
              </p>
              <Link
                href="/why"
                className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:underline"
              >
                Смотреть отличия
                <ArrowRight className="size-3" />
              </Link>
            </div>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  tooltip={user.name}
                  className="h-11 data-active:bg-transparent"
                >
                  <Avatar person={user} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-foreground">
                      {user.name}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {user.email}
                    </span>
                  </span>
                  <ChevronsUpDown className="size-3.5 text-muted-foreground" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                side="top"
                sideOffset={6}
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56"
              >
                <DropdownMenuLabel className="truncate text-[11px] font-normal text-muted-foreground">
                  {user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={`/u/${user.username ?? "alexey"}`}>
                    <UserRound />
                    Мой профиль
                  </Link>
                </DropdownMenuItem>
                {demoMode ? (
                  <DropdownMenuItem asChild>
                    <Link href="/login">
                      <LogIn />
                      Войти в аккаунт
                    </Link>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    onSelect={() => {
                      void signOutAction();
                    }}
                  >
                    <LogOut />
                    Выйти
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
        {demoMode && !collapsed && (
          <div className="flex items-center gap-2 rounded-lg border border-accent-amber/15 bg-accent-amber/[0.06] px-2.5 py-1.5 text-[10px] text-accent-amber/80">
            <span className="size-1.5 rounded-full bg-accent-amber" />
            Demo-режим без Supabase
          </div>
        )}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function WorkspaceHeader({
  activeLabel,
  user,
}: {
  activeLabel: string;
  user: DemoPerson;
}) {
  const { plan } = useOnboarding();

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <SidebarTrigger className="-ml-1 text-muted-foreground" />
        <Separator
          orientation="vertical"
          className="mr-1 hidden h-4 data-[orientation=vertical]:h-4 sm:block"
        />
        <div className="hidden min-w-0 items-center gap-2 text-xs sm:flex">
          <span className="font-mono text-[10px] text-muted-foreground/70">
            {plan?.project.key ?? demoProject.key}
          </span>
          <span className="text-muted-foreground/40">/</span>
          <span className="truncate font-medium text-foreground">
            {activeLabel}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button onClick={openDeployGate} aria-label="Задеплоить" className="text-xs motion-reduce:transition-none">
          <Rocket className="size-3.5" /><span className="hidden sm:inline">Задеплоить</span>
        </Button>
        <button
          type="button"
          aria-label="Найти или перейти"
          onClick={() => {
            window.dispatchEvent(new Event("open-command-menu"));
          }}
          className="inline-flex h-8 items-center gap-2 rounded-lg border border-border bg-card px-2.5 text-xs text-muted-foreground transition-colors hover:border-border hover:bg-card hover:text-foreground"
        >
          <Search className="size-3.5" />
          <span className="hidden lg:inline">Найти или перейти</span>
          <kbd className="ml-0.5 hidden items-center gap-0.5 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground lg:flex">
            ⌘K
          </kbd>
        </button>
        <ThemeToggle />
        <Badge
          variant="emerald"
          className="hidden gap-1.5 border-accent-emerald/20 bg-accent-emerald/10 text-[10px] md:inline-flex"
        >
          <span className="size-1.5 rounded-full bg-accent-emerald" />
          Guardrails ON
        </Badge>
        <Avatar person={user} size="sm" className="sm:hidden" />
      </div>
    </header>
  );
}

function CommandMenu() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setOpen((current) => !current);
      }
    }
    function onOpenEvent() {
      setOpen(true);
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("open-command-menu", onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("open-command-menu", onOpenEvent);
    };
  }, []);

  const groups = useMemo(
    () => [
      { label: "Рабочее пространство", items: primaryNav },
      { label: "Продукт", items: secondaryNav },
    ],
    [],
  );

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Командная палитра"
      description="Перейти к странице или фиче"
      className="nf-workspace-dialog sm:max-w-xl"
    >
      <Command>
        <CommandInput placeholder="Перейти к странице или фиче…" />
        <CommandList>
          <CommandEmpty>Ничего не найдено</CommandEmpty>
          {groups.map((group) => (
            <CommandGroup key={group.label} heading={group.label}>
              {group.items.map((item) => (
                <CommandItem
                  key={item.href}
                  value={`${item.label} ${item.hint}`}
                  onSelect={() => go(item.href)}
                >
                  <item.icon className="text-muted-foreground" />
                  <span className="flex-1">{item.label}</span>
                  <CommandShortcut className="hidden sm:inline">{item.hint}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
        <div className="flex items-center justify-between border-t border-border px-3 py-2 text-[10px] text-muted-foreground">
          <span>NodiFly</span>
          <span className="flex items-center gap-2">
            <PanelLeftIcon className="size-3" />⌘B — сайдбар
          </span>
        </div>
      </Command>
    </CommandDialog>
  );
}
