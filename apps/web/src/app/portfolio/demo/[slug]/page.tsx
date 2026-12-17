import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoPortfolioPage } from "@/components/portfolio/demo-portfolio-page";
import {
  demoPortfolios,
  getDemoPortfolio,
} from "@/lib/demo/portfolios";

type RouteProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return demoPortfolios.map((portfolio) => ({ slug: portfolio.slug }));
}

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const { slug } = await params;
  const portfolio = getDemoPortfolio(slug);

  if (!portfolio) {
    return { title: "Портфолио не найдено — Project Brain" };
  }

  return {
    title: `${portfolio.name} — ${portfolio.role} · Demo portfolio`,
    description: portfolio.intro,
    openGraph: {
      title: `${portfolio.name} — ${portfolio.role}`,
      description: portfolio.headline,
      images: [
        {
          url: portfolio.heroImage,
          width: 1200,
          height: 800,
          alt: portfolio.heroAlt,
        },
      ],
    },
  };
}

export default async function DemoPortfolioRoute({ params }: RouteProps) {
  const { slug } = await params;
  const portfolio = getDemoPortfolio(slug);

  if (!portfolio) {
    notFound();
  }

  return <DemoPortfolioPage portfolio={portfolio} />;
}
