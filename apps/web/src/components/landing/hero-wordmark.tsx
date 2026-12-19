"use client";

import { useId } from "react";

export function HeroWordmark() {
  const id = useId();
  const text = <text x="0" y="21">NODIFLY</text>;

  return (
    <div className="group mt-5 flex w-fit items-center gap-2 font-brand text-xl font-medium tracking-[0.02em] transition-[letter-spacing] duration-300 motion-safe:hover:tracking-[0.06em] motion-reduce:transition-none">
      <svg role="img" aria-label="NodiFly" width="112" height="28" className="fill-current">
        <title>NodiFly</title>
        <defs>
          <clipPath id={`${id}-letters`}>{text}</clipPath>
          <linearGradient id={`${id}-light`}>
            <stop stopColor="var(--hero-cyan-a)" stopOpacity="0" />
            <stop offset="50%" stopColor="var(--hero-cyan-b)" />
            <stop offset="100%" stopColor="var(--hero-cyan-c)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g aria-hidden>
          <text y="21">
            {Array.from("NODIFLY", (letter, index) => (
              <tspan key={letter} className="nf-wordmark-draw" style={{ animationDelay: `${index * 40}ms`, transformBox: "fill-box" }}>{letter}</tspan>
            ))}
          </text>
          <g clipPath={`url(#${id}-letters)`}>
            <rect className="nf-wordmark-sweep" width="100%" height="100%" fill={`url(#${id}-light)`} />
          </g>
        </g>
      </svg>
      <span aria-hidden className="nf-hero-node size-2 rounded-full border border-muted-foreground transition-colors group-hover:border-hero-cyan-b motion-reduce:transition-none" />
    </div>
  );
}
