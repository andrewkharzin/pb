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
  cyan: "border-accent-cyan/25 bg-accent-cyan/10 text-accent-cyan",
  violet: "border-accent-violet/25 bg-accent-violet/10 text-accent-violet",
  emerald: "border-accent-emerald/25 bg-accent-emerald/10 text-accent-emerald",
  amber: "border-accent-amber/25 bg-accent-amber/10 text-accent-amber",
  rose: "border-accent-rose/25 bg-accent-rose/10 text-accent-rose",
  slate: "border-border bg-muted/50 text-foreground/80",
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
