import Link from "next/link";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  href?: string;
  compact?: boolean;
  /** Render the wordmark with the techno brand face. */
  brand?: boolean;
};

function Mark({ compact }: { compact: boolean }) {
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground",
        compact ? "size-8" : "size-8",
      )}
    >
      <span className="absolute inset-0 rounded-lg bg-[radial-gradient(circle_at_30%_18%,rgba(255,255,255,0.28),transparent_58%)]" />
      <span className="absolute inset-0 rounded-lg ring-1 ring-inset ring-white/25" />
      <svg viewBox="0 0 24 24" className="relative size-4" aria-hidden>
        <g
          stroke="currentColor"
          strokeWidth="1.4"
          fill="none"
          strokeLinecap="round"
        >
          <path d="M6.5 17.5 12 12l5.5 5.5" opacity="0.5" />
          <path d="M6.5 6.5 12 12l5.5-5.5" opacity="0.5" />
          <path d="M12 12V4.8" opacity="0.75" />
          <path d="M12 12v7.2" opacity="0.75" />
        </g>
        <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        <circle cx="6.5" cy="6.5" r="1.5" fill="currentColor" />
        <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor" opacity="0.75" />
        <circle cx="6.5" cy="17.5" r="1.5" fill="currentColor" opacity="0.75" />
        <circle cx="17.5" cy="17.5" r="1.5" fill="currentColor" opacity="0.5" />
      </svg>
    </span>
  );
}

export function Logo({
  className,
  href = "/",
  compact = false,
  brand = false,
}: LogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Mark compact={compact} />
      {!compact && (
        <span
          className={cn(
            "truncate text-sm font-semibold tracking-tight text-foreground",
            brand && "font-brand tracking-[0.02em] uppercase",
          )}
        >
          {brand ? (
            <>
              Nodi<span className="text-primary">Fly</span>
            </>
          ) : (
            "NodiFly"
          )}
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
