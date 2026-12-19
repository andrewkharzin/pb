import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "cyan"
  | "violet"
  | "emerald"
  | "amber"
  | "rose"
  | "slate";

const variants: Record<BadgeVariant, string> = {
  default: "border-border bg-surface-2 text-muted-foreground",
  cyan: "border-border bg-surface-2 text-muted-foreground",
  violet: "border-border bg-surface-2 text-muted-foreground",
  emerald: "border-accent-emerald/25 bg-accent-emerald/10 text-accent-emerald",
  amber: "border-accent-amber/25 bg-accent-amber/10 text-accent-amber",
  rose: "border-accent-rose/25 bg-accent-rose/10 text-accent-rose",
  slate: "border-border bg-surface-2 text-foreground/80",
};

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-none tracking-tight",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
