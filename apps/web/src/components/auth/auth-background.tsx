export function AuthBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-background" />
      <div className="auth-grid absolute inset-0" />

      <div className="auth-orb auth-orb-cyan absolute -left-40 top-[-10%] size-[34rem] rounded-full bg-accent-cyan/20 blur-[120px]" />
      <div className="auth-orb auth-orb-violet absolute -right-48 top-1/3 size-[30rem] rounded-full bg-accent-violet/20 blur-[130px]" />
      <div className="auth-orb auth-orb-blue absolute bottom-[-20%] left-1/3 size-[26rem] rounded-full bg-accent-indigo/15 blur-[120px]" />

      <svg
        className="absolute inset-0 h-full w-full opacity-20 dark:opacity-35"
        viewBox="0 0 1200 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="auth-line" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent-cyan)" stopOpacity="0.7" />
            <stop offset="100%" stopColor="var(--accent-violet)" stopOpacity="0.25" />
          </linearGradient>
          <radialGradient id="auth-node">
            <stop offset="0%" stopColor="var(--accent-cyan)" />
            <stop offset="100%" stopColor="var(--accent-cyan)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g className="auth-graph-line" stroke="url(#auth-line)" strokeWidth="1.2">
          <path d="M90 700 L260 560 L430 650 L620 470 L820 540 L1090 300" />
          <path d="M180 190 L390 260 L560 170 L760 260 L1010 140" />
          <path d="M260 560 L390 260" />
          <path d="M430 650 L560 170" />
          <path d="M620 470 L760 260" />
          <path d="M820 540 L1010 140" />
          <path d="M560 170 L620 470" />
        </g>

        <g fill="url(#auth-node)">
          <circle cx="90" cy="700" r="18" />
          <circle cx="260" cy="560" r="24" />
          <circle cx="430" cy="650" r="16" />
          <circle cx="620" cy="470" r="26" />
          <circle cx="820" cy="540" r="16" />
          <circle cx="1090" cy="300" r="22" />
          <circle cx="180" cy="190" r="16" />
          <circle cx="390" cy="260" r="22" />
          <circle cx="560" cy="170" r="18" />
          <circle cx="760" cy="260" r="24" />
          <circle cx="1010" cy="140" r="16" />
        </g>

        <g fill="var(--accent-cyan)">
          <circle cx="260" cy="560" r="3" />
          <circle cx="620" cy="470" r="3" />
          <circle cx="390" cy="260" r="3" />
          <circle cx="760" cy="260" r="3" />
        </g>
      </svg>

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,color-mix(in_oklab,var(--background)_55%,transparent)_70%,var(--background)_100%)]" />
    </div>
  );
}
