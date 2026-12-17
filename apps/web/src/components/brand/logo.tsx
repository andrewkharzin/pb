import Link from "next/link";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  href?: string;
  compact?: boolean;
};

export function Logo({ className, href = "/", compact = false }: LogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "relative flex shrink-0 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground shadow-[0_0_0_1px_oklch(0.78_0.135_205/20%)]",
          compact ? "size-8 text-xs" : "size-8 text-[13px]",
        )}
      >
        <span className="absolute inset-0 rounded-lg bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.22),transparent_55%)]" />
        <span className="relative">PB</span>
      </span>
      {!compact && (
        <span className="truncate text-sm font-semibold tracking-tight text-foreground">
          Project Brain
        </span>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex min-w-0">
      {content}
    </Link>
  );
}
