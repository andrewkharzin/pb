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
  default: "border-border bg-muted/50 text-muted-foreground",
  cyan: "border-primary/25 bg-primary/10 text-primary",
  violet: "border-violet-400/25 bg-violet-400/10 text-accent-violet",
  emerald: "border-emerald-400/25 bg-emerald-400/10 text-accent-emerald",
  amber: "border-amber-400/25 bg-amber-400/10 text-accent-amber",
  rose: "border-rose-400/25 bg-rose-400/10 text-accent-rose",
  slate: "border-slate-400/20 bg-slate-400/10 text-foreground/90",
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
