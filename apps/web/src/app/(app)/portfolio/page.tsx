import type { Metadata } from "next";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { PortfolioClient } from "@/components/portfolio/portfolio-client";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";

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
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 text-xs text-slate-300 transition hover:border-cyan-400/30 hover:text-white"
            >
              Посмотреть доказательства
              <ArrowUpRight className="size-3" />
            </Link>
          </>
        }
      />

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
        <span>
          Публичная страница читается <span className="font-mono">anon</span>{" "}
          только при <span className="font-mono">status = published</span> и{" "}
          <span className="font-mono">is_public</span>
        </span>
        <span className="text-slate-700">·</span>
        <span>Попробуйте переключить тему и опубликовать черновик</span>
      </div>

      <div className="mt-5">
        <PortfolioClient />
      </div>
    </>
  );
}
