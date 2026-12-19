export function AuthBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-background" />
      <div className="auth-grid absolute inset-0" />

      <svg
        className="absolute inset-0 h-full w-full opacity-[0.10] dark:opacity-[0.16]"
        viewBox="0 0 1200 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <g stroke="var(--muted-foreground)" strokeOpacity="0.5" strokeWidth="1.1">
          <path d="M90 700 L260 560 L430 650 L620 470 L820 540 L1090 300" />
          <path d="M180 190 L390 260 L560 170 L760 260 L1010 140" />
          <path d="M260 560 L390 260" />
          <path d="M430 650 L560 170" />
          <path d="M620 470 L760 260" />
          <path d="M820 540 L1010 140" />
          <path d="M560 170 L620 470" />
        </g>

        <g fill="var(--muted-foreground)" fillOpacity="0.35">
          <circle cx="90" cy="700" r="5" />
          <circle cx="260" cy="560" r="7" />
          <circle cx="430" cy="650" r="5" />
          <circle cx="620" cy="470" r="8" />
          <circle cx="820" cy="540" r="5" />
          <circle cx="1090" cy="300" r="6" />
          <circle cx="180" cy="190" r="5" />
          <circle cx="390" cy="260" r="6" />
          <circle cx="560" cy="170" r="5" />
          <circle cx="760" cy="260" r="7" />
          <circle cx="1010" cy="140" r="5" />
        </g>

        <g fill="var(--accent-ink)">
          <circle cx="260" cy="560" r="3" />
          <circle cx="620" cy="470" r="3" />
          <circle cx="390" cy="260" r="3" />
          <circle cx="760" cy="260" r="3" />
        </g>
      </svg>

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,color-mix(in_oklab,var(--background)_60%,transparent)_72%,var(--background)_100%)]" />
    </div>
  );
}
