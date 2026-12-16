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
  default: "border-white/10 bg-white/5 text-slate-300",
  cyan: "border-cyan-400/25 bg-cyan-400/10 text-cyan-200",
  violet: "border-violet-400/25 bg-violet-400/10 text-violet-200",
  emerald: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
  amber: "border-amber-400/25 bg-amber-400/10 text-amber-200",
  rose: "border-rose-400/25 bg-rose-400/10 text-rose-200",
  slate: "border-slate-400/20 bg-slate-400/10 text-slate-300",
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
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
