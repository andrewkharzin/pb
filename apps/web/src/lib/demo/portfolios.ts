import type { DemoPortfolio } from "./portfolio-types";
import { portfolioAlexey, portfolioMira } from "./portfolios-a";
import { portfolioLev, portfolioPolina } from "./portfolios-b";

export type {
  DemoPortfolio,
  PortfolioAccent,
  PortfolioCase,
  PortfolioExperience,
  PortfolioMetric,
  PortfolioMiniProject,
  PortfolioPrinciple,
  PortfolioSkillGroup,
} from "./portfolio-types";

export const demoPortfolios: DemoPortfolio[] = [
  portfolioAlexey,
  portfolioMira,
  portfolioLev,
  portfolioPolina,
];

export function getDemoPortfolio(slug: string) {
  return demoPortfolios.find((portfolio) => portfolio.slug === slug);
}
