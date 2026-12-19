import type { UserAccent } from "@/lib/demo/users";

type AccentClasses = {
  text: string;
  bg: string;
  chip: string;
  border: string;
  soft: string;
  gradient: string;
  ring: string;
  cssVar: string;
};

export const accentClasses: Record<UserAccent, AccentClasses> = {
  cyan: {
    text: "text-accent-cyan",
    bg: "bg-accent-cyan",
    chip: "border-accent-cyan/25 bg-accent-cyan/10 text-accent-cyan",
    border: "border-accent-cyan/30",
    soft: "bg-accent-cyan/[0.07]",
    gradient: "from-accent-cyan to-accent-indigo",
    ring: "ring-accent-cyan/30",
    cssVar: "var(--accent-cyan)",
  },
  violet: {
    text: "text-accent-violet",
    bg: "bg-accent-violet",
    chip: "border-accent-violet/25 bg-accent-violet/10 text-accent-violet",
    border: "border-accent-violet/30",
    soft: "bg-accent-violet/[0.07]",
    gradient: "from-accent-violet to-accent-magenta",
    ring: "ring-accent-violet/30",
    cssVar: "var(--accent-violet)",
  },
  emerald: {
    text: "text-accent-emerald",
    bg: "bg-accent-emerald",
    chip: "border-accent-emerald/25 bg-accent-emerald/10 text-accent-emerald",
    border: "border-accent-emerald/30",
    soft: "bg-accent-emerald/[0.07]",
    gradient: "from-accent-emerald to-accent-cyan",
    ring: "ring-accent-emerald/30",
    cssVar: "var(--accent-emerald)",
  },
  amber: {
    text: "text-accent-amber",
    bg: "bg-accent-amber",
    chip: "border-accent-amber/25 bg-accent-amber/10 text-accent-amber",
    border: "border-accent-amber/30",
    soft: "bg-accent-amber/[0.07]",
    gradient: "from-accent-amber to-accent-rose",
    ring: "ring-accent-amber/30",
    cssVar: "var(--accent-amber)",
  },
  rose: {
    text: "text-accent-rose",
    bg: "bg-accent-rose",
    chip: "border-accent-rose/25 bg-accent-rose/10 text-accent-rose",
    border: "border-accent-rose/30",
    soft: "bg-accent-rose/[0.07]",
    gradient: "from-accent-rose to-accent-magenta",
    ring: "ring-accent-rose/30",
    cssVar: "var(--accent-rose)",
  },
  indigo: {
    text: "text-accent-indigo",
    bg: "bg-accent-indigo",
    chip: "border-accent-indigo/25 bg-accent-indigo/10 text-accent-indigo",
    border: "border-accent-indigo/30",
    soft: "bg-accent-indigo/[0.07]",
    gradient: "from-accent-indigo to-accent-violet",
    ring: "ring-accent-indigo/30",
    cssVar: "var(--accent-indigo)",
  },
  sky: {
    text: "text-accent-sky",
    bg: "bg-accent-sky",
    chip: "border-accent-sky/25 bg-accent-sky/10 text-accent-sky",
    border: "border-accent-sky/30",
    soft: "bg-accent-sky/[0.07]",
    gradient: "from-accent-sky to-accent-cyan",
    ring: "ring-accent-sky/30",
    cssVar: "var(--accent-sky)",
  },
  magenta: {
    text: "text-accent-magenta",
    bg: "bg-accent-magenta",
    chip: "border-accent-magenta/25 bg-accent-magenta/10 text-accent-magenta",
    border: "border-accent-magenta/30",
    soft: "bg-accent-magenta/[0.07]",
    gradient: "from-accent-magenta to-accent-violet",
    ring: "ring-accent-magenta/30",
    cssVar: "var(--accent-magenta)",
  },
};
