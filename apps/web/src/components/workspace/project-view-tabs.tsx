"use client";

import { ChartGantt, Columns3, Map as MapIcon, Network, Radio } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const views = [
  { href: "/board", label: "Доска", icon: Columns3 },
  { href: "/graph", label: "Граф", icon: Network },
  { href: "/map", label: "Карта", icon: MapIcon },
  { href: "/pulse", label: "Пульс", icon: Radio },
  { href: "/timeline", label: "Таймлайн", icon: ChartGantt },
];

export function ProjectViewTabs({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <div className={cn("flex flex-wrap", className)}>
      <nav aria-label="Вид проекта" className="inline-flex rounded-xl border border-border bg-card p-1">
        {views.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              aria-label={label}
              title={label}
              className={cn(
                "inline-flex h-8 items-center gap-2 rounded-lg px-3 text-xs",
                active
                  ? "bg-surface-2 text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
