import type { ShotKind } from "@/components/portfolio/product-shot";

const shots: Record<string, ShotKind> = {
  "alexey-morozov": "board",
  "mira-sokolova": "dashboard",
  "lev-vereshchagin": "brain",
  "polina-kim": "graph",
  "forge-dashboard": "dashboard",
  "forge-board": "board",
  "forge-graph": "graph",
  "forge-timeline": "timeline",
  "forge-brain": "brain",
  "forge-integrations": "integrations",
  "forge-portfolio": "portfolio",
};

export function shotKind(slug: string, image?: string): ShotKind {
  const name = image?.split("/").pop()?.replace(/\.svg$/, "");
  return (name && shots[name]) || shots[slug] || "dashboard";
}
