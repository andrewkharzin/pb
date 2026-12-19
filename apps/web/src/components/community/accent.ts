import type { UserAccent } from "@/lib/demo/users";

type AccentClasses = {
  /** Neutral meta text — accents are signals, not decoration. */
  text: string;
  /** Micro-fill used only for status dots and 1px bars. */
  bg: string;
  /** Neutral chip/pill. */
  chip: string;
  border: string;
  soft: string;
  gradient: string;
  ring: string;
  /** CSS var reserved for micro data-viz (bars, heat cells). */
  cssVar: string;
};

const neutral: Omit<AccentClasses, "bg" | "cssVar"> = {
  text: "text-muted-foreground",
  chip: "border-border bg-surface-2 text-foreground/80",
  border: "border-border",
  soft: "bg-surface-2",
  gradient: "",
  ring: "ring-border",
};

/** Per-accent tone kept only for the smallest signals. */
const dot: Record<UserAccent, string> = {
  cyan: "bg-accent-cyan",
  violet: "bg-accent-violet",
  emerald: "bg-accent-emerald",
  amber: "bg-accent-amber",
  rose: "bg-accent-rose",
  indigo: "bg-accent-indigo",
  sky: "bg-accent-sky",
  magenta: "bg-accent-magenta",
};

const ink: Record<UserAccent, string> = {
  cyan: "var(--accent-cyan)",
  violet: "var(--accent-violet)",
  emerald: "var(--accent-emerald)",
  amber: "var(--accent-amber)",
  rose: "var(--accent-rose)",
  indigo: "var(--accent-indigo)",
  sky: "var(--accent-sky)",
  magenta: "var(--accent-magenta)",
};

export const accentClasses: Record<UserAccent, AccentClasses> = Object.fromEntries(
  (Object.keys(dot) as UserAccent[]).map((key) => [
    key,
    { ...neutral, bg: dot[key], cssVar: ink[key] },
  ]),
) as Record<UserAccent, AccentClasses>;
