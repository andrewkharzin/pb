export type PortfolioAccent = "cyan" | "violet" | "emerald" | "amber";

export type PortfolioMetric = {
  value: string;
  label: string;
};

export type PortfolioCase = {
  slug: string;
  year: string;
  title: string;
  role: string;
  summary: string;
  image: string;
  imageAlt: string;
  problem: string;
  solution: string;
  result: string;
  metrics: PortfolioMetric[];
  stack: string[];
  evidence: { key: string; label: string }[];
};

export type PortfolioMiniProject = {
  title: string;
  meta: string;
  summary: string;
  stack: string[];
};

export type PortfolioPrinciple = {
  title: string;
  text: string;
};

export type PortfolioExperience = {
  period: string;
  role: string;
  company: string;
  note: string;
};

export type PortfolioSkillGroup = {
  label: string;
  items: string[];
};

export type DemoPortfolio = {
  slug: string;
  name: string;
  role: string;
  initials: string;
  location: string;
  availability: string;
  accent: PortfolioAccent;
  headline: string;
  intro: string;
  about: string;
  heroImage: string;
  heroAlt: string;
  heroCaption: string;
  email: string;
  stats: PortfolioMetric[];
  skillGroups: PortfolioSkillGroup[];
  cases: PortfolioCase[];
  moreProjects: PortfolioMiniProject[];
  principles: PortfolioPrinciple[];
  experience: PortfolioExperience[];
  contactNote: string;
};
