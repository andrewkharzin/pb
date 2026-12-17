import type { Metadata } from "next";
import {
  ArrowUpRight,
  LayoutGrid,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PortfolioClient } from "@/components/portfolio/portfolio-client";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { demoPortfolios } from "@/lib/demo/portfolios";

export const metadata: Metadata = {
  title: "Portfolio Forge — Project Brain",
};

export default function PortfolioPage() {
  return (
    <>
      <PageHeader
        eyebrow="Portfolio Forge"
        title="Портфолио из доказательств, а не из фантазий"
        description="Страница собирается из завершённых задач, коммитов, документов и артефактов. AI пишет сторителлинг, но каждый блок можно проверить по узлу графа."
        actions={
          <>
            <Badge variant="emerald">
              <ShieldCheck className="size-3" />
              evidence-first
            </Badge>
            <Link
              href="/graph"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted/30 px-3.5 text-xs text-foreground/90 transition hover:border-cyan-400/30 hover:text-foreground"
            >
              Посмотреть доказательства
              <ArrowUpRight className="size-3" />
            </Link>
          </>
        }
      />

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span>
          Публичная страница читается <span className="font-mono">anon</span>{" "}
          только при <span className="font-mono">status = published</span> и{" "}
          <span className="font-mono">is_public</span>
        </span>
        <span className="text-muted-foreground/50">·</span>
        <span>Попробуйте переключить тему и опубликовать черновик</span>
      </div>

      <section className="mt-5 rounded-2xl border border-border bg-card/50 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
              <LayoutGrid className="size-4 text-accent-cyan" />
              Демо-портфолио
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
              Четыре публичных страницы для разных ролей: изометрические
              экраны продуктов, кейсы с метриками и доказательства из графа.
            </p>
          </div>
          <Link
            href="/portfolio/demo"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted/30 px-3.5 text-xs font-medium text-foreground/90 transition hover:border-cyan-400/30 hover:text-foreground"
          >
            Открыть галерею
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {demoPortfolios.map((portfolio) => (
            <Link
              key={portfolio.slug}
              href={`/portfolio/demo/${portfolio.slug}`}
              className="group rounded-xl border border-border bg-background/60 p-2.5 transition hover:border-cyan-400/30"
            >
              <div className="overflow-hidden rounded-lg border border-border/60 bg-[#eaf1f8]">
                <Image
                  src={portfolio.heroImage}
                  alt={portfolio.heroAlt}
                  width={1200}
                  height={800}
                  unoptimized
                  className="h-auto w-full transition duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="mt-3 flex items-start justify-between gap-2 px-1 pb-1">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-foreground">
                    {portfolio.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {portfolio.role}
                  </p>
                </div>
                <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-muted-foreground transition group-hover:text-cyan-500" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-5">
        <PortfolioClient />
      </div>
    </>
  );
}
