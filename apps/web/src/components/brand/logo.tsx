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
      <span className="absolute inset-0 rounded-lg bg-[radial-gradient(circle_at_30%_18%,currentColor,transparent_58%)] opacity-25" />
      <span className="absolute inset-0 rounded-lg ring-1 ring-inset ring-primary-foreground/25" />
      <svg
        viewBox="0 0 24 24"
        className="relative size-5"
        fill="currentColor"
        aria-hidden
      >
        <g
          stroke="currentColor"
          strokeWidth="1.4"
          fill="none"
          strokeLinecap="round"
        >
          <path d="M2 12a10 10 0 0 1 17-7" strokeOpacity="0.18" />
          <path d="M20 12a8 8 0 0 1-14 5.3" strokeOpacity="0.28" />
          <path d="M5 7l7 5 7 5M6 18l6-6 5.6-5.6M12 12V4" strokeOpacity="0.6" />
          <circle cx="19" cy="5" r="1.9" />
        </g>
        <circle className="nf-mark-node" cx="12" cy="12" r="2.8" />
        <circle cx="5" cy="7" r="1.9" />
        <circle cx="12" cy="4" r="1.3" opacity="0.7" />
        <circle cx="6" cy="18" r="1.6" opacity="0.85" />
        <circle cx="19" cy="17" r="1.8" opacity="0.95" />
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
            <span className="nf-wordmark" data-text="NodiFly">
              Nodi<span className="text-primary">Fly</span>
            </span>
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
