"use client";

import { Maximize2, Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";
import type { CanvasViewport } from "./use-canvas-viewport";
import { cn } from "@/lib/utils";

type CanvasChromeProps = {
  viewport: CanvasViewport;
  /** Полотно: svg с узлами и связями. */
  children: ReactNode;
  toolbar?: ReactNode;
  title?: ReactNode;
  actions?: ReactNode;
  dock?: ReactNode;
  legend?: ReactNode;
  hudLeft?: string[];
  hudRight?: string[];
  /** Плавающий слой поверх полотна (подписи, подсказки). */
  overlay?: ReactNode;
  onFit?: () => void;
  minHeight?: number;
  className?: string;
  label?: string;
};

export function CanvasChrome({
  viewport,
  children,
  toolbar,
  title,
  actions,
  dock,
  legend,
  hudLeft,
  hudRight,
  overlay,
  onFit,
  minHeight = 460,
  className,
  label,
}: CanvasChromeProps) {
  return (
    <div
      ref={viewport.shellRef}
      data-panning={viewport.panning}
      className={cn("nf-canvas-shell group/canvas", className)}
      style={{ minHeight }}
      aria-label={label}
      role="group"
      {...viewport.handlers}
    >
      <div aria-hidden className="nf-canvas-sheen pointer-events-none absolute inset-0" />

      <div className="relative">
        {children}
      </div>

      {overlay}

      <div className="pointer-events-none absolute inset-0">
        {toolbar && (
          <div
            data-canvas-ui
            className="pointer-events-auto absolute left-3 top-3 z-20 flex max-w-[calc(100%-5.5rem)] flex-wrap items-center gap-1.5"
          >
            {toolbar}
          </div>
        )}

        {title && (
          <div className="absolute left-1/2 top-3 z-10 max-w-[min(52%,22rem)] -translate-x-1/2">
            {title}
          </div>
        )}

        {actions && (
          <div
            data-canvas-ui
            className="pointer-events-auto absolute right-3 top-3 z-20 flex items-center gap-1.5"
          >
            {actions}
          </div>
        )}

        <div
          data-canvas-ui
          className="pointer-events-auto absolute right-3 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-1"
        >
          <CanvasControl
            label="Приблизить"
            onClick={(event) => viewport.zoomBy(1.22, { x: event.clientX, y: event.clientY })}
          >
            <Plus className="size-3.5" />
          </CanvasControl>
          <CanvasControl
            label="Отдалить"
            onClick={(event) => viewport.zoomBy(1 / 1.22, { x: event.clientX, y: event.clientY })}
          >
            <Minus className="size-3.5" />
          </CanvasControl>
          <CanvasControl
            label="Вписать в экран"
            onClick={() => (onFit ? onFit() : viewport.reset())}
          >
            <Maximize2 className="size-3.5" />
          </CanvasControl>
          <span className="nf-canvas-hud pt-1">{viewport.zoomPercent}%</span>
        </div>

        <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex max-w-[min(58%,28rem)] flex-col gap-1.5">
          {legend && (
            <div className="hidden flex-wrap items-center gap-x-3 gap-y-1 sm:flex">
              {legend}
            </div>
          )}
          {hudLeft && hudLeft.length > 0 && (
            <div className="nf-canvas-hud space-y-0.5">
              {hudLeft.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          )}
        </div>

        {hudRight && hudRight.length > 0 && (
          <div className="nf-canvas-hud absolute bottom-3 right-3 z-10 space-y-0.5 text-right">
            {hudRight.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        )}

        {dock && (
          <div
            data-canvas-ui
            className="pointer-events-auto absolute bottom-3 left-1/2 z-20 w-[min(100%-1.5rem,44rem)] -translate-x-1/2"
          >
            {dock}
          </div>
        )}
      </div>
    </div>
  );
}

function CanvasControl({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="flex size-7 items-center justify-center rounded-lg border border-border bg-card/70 text-muted-foreground backdrop-blur transition hover:border-foreground/20 hover:bg-surface-hover hover:text-foreground active:scale-95"
    >
      {children}
    </button>
  );
}

/** Плавающая «пилюля» верхнего ряда — фильтры, режимы, поиск. */
export function CanvasPill({
  active,
  onClick,
  title,
  children,
  className,
}: {
  active?: boolean;
  onClick?: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "nf-canvas-chip inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] text-muted-foreground transition hover:text-foreground",
        active && "border-foreground/25 text-foreground",
        active && "bg-card/90",
        className,
      )}
    >
      {children}
    </button>
  );
}
