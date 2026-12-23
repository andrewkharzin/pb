"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Пан и зум полотна-графа: тянем — двигаем, колесо — масштаб к курсору,
 * кнопки — плюс/минус/вписать. Пересчёт экранных координат идёт через
 * матрицу SVG (getScreenCTM), поэтому письмо и полотно совпадают при
 * любом размере окна.
 */

export type CanvasViewportState = { x: number; y: number; k: number };

export type CanvasBounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

type Options = {
  /** Логический размер полотна в координатах SVG. */
  width: number;
  height: number;
  min?: number;
  max?: number;
};

const DRAG_SLOP = 3;

export function useCanvasViewport({
  width,
  height,
  min = 0.5,
  max = 2.2,
}: Options) {
  const [view, setView] = useState<CanvasViewportState>({ x: 0, y: 0, k: 1 });
  const [panning, setPanning] = useState(false);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const drag = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    scaleX: number;
    scaleY: number;
    moved: boolean;
  } | null>(null);
  const dragged = useRef(false);

  const clamp = useCallback(
    (k: number) => Math.min(max, Math.max(min, k)),
    [max, min],
  );

  /** Экранные пиксели → координаты полотна. */
  const toUser = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (svg && matrix && matrix.a !== 0) {
      const inverse = matrix.inverse();
      return {
        x: inverse.a * clientX + inverse.c * clientY + inverse.e,
        y: inverse.b * clientX + inverse.d * clientY + inverse.f,
      };
    }
    const rect = shellRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) * width) / rect.width,
      y: ((clientY - rect.top) * height) / rect.height,
    };
  }, [width, height]);

  const zoomAround = useCallback(
    (nextK: number, anchor?: { x: number; y: number }) => {
      setView((current) => {
        const k = clamp(nextK);
        if (k === current.k) return current;
        const point = anchor ?? { x: width / 2, y: height / 2 };
        return {
          k,
          x: current.x + (current.k - k) * point.x,
          y: current.y + (current.k - k) * point.y,
        };
      });
    },
    [clamp, width, height],
  );

  const zoomBy = useCallback(
    (factor: number, anchorClient?: { x: number; y: number }) => {
      zoomAround(
        clamp(view.k * factor),
        anchorClient ? toUser(anchorClient.x, anchorClient.y) : undefined,
      );
    },
    [clamp, toUser, view.k, zoomAround],
  );

  const fit = useCallback(
    (area: CanvasBounds, pad = 64) => {
      const spanX = Math.max(1, area.maxX - area.minX);
      const spanY = Math.max(1, area.maxY - area.minY);
      const k = clamp(
        Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY),
      );
      const cx = (area.minX + area.maxX) / 2;
      const cy = (area.minY + area.maxY) / 2;
      setView({ k, x: width / 2 - k * cx, y: height / 2 - k * cy });
    },
    [clamp, width, height],
  );

  const reset = useCallback(() => setView({ x: 0, y: 0, k: 1 }), []);

  /** Клик после протяжки не должен выбирать узел. */
  const wasPan = useCallback(() => {
    if (!dragged.current) return false;
    dragged.current = false;
    return true;
  }, []);

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const target = event.target as Element | null;
      if (target?.closest("[data-canvas-ui]")) return;
      const matrix = svgRef.current?.getScreenCTM();
      const inverse = matrix && matrix.a !== 0 ? matrix.inverse() : null;
      // Захват указателя включаем только на реальном протягивании: иначе
      // клик по узлу уехал бы на полотно вместе с capture.
      drag.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: view.x,
        originY: view.y,
        scaleX: inverse?.a ?? 1,
        scaleY: inverse?.d ?? 1,
        moved: false,
      };
      dragged.current = false;
    },
    [view.x, view.y],
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const state = drag.current;
      if (!state || state.pointerId !== event.pointerId) return;
      const dx = (event.clientX - state.startX) * state.scaleX;
      const dy = (event.clientY - state.startY) * state.scaleY;
      if (!state.moved) {
        if (Math.hypot(dx, dy) < DRAG_SLOP) return;
        state.moved = true;
        dragged.current = true;
        setPanning(true);
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      const limitX = width * 2.5;
      const limitY = height * 2.5;
      setView((current) => ({
        ...current,
        x: Math.max(-limitX, Math.min(limitX, state.originX + dx)),
        y: Math.max(-limitY, Math.min(limitY, state.originY + dy)),
      }));
    },
    [height, width],
  );

  const onPointerUp = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state || state.pointerId !== event.pointerId) return;
    drag.current = null;
    setPanning(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  // Колесо вешаем вручную: нужен preventDefault, а React-обработчик пассивный.
  useEffect(() => {
    const node = shellRef.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      if ((event.target as Element | null)?.closest("[data-canvas-ui]")) return;
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0016);
      const anchor = toUser(event.clientX, event.clientY);
      setView((current) => {
        const k = clamp(current.k * factor);
        if (k === current.k) return current;
        return {
          k,
          x: current.x + (current.k - k) * anchor.x,
          y: current.y + (current.k - k) * anchor.y,
        };
      });
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [clamp, toUser]);

  const handlers = {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: onPointerUp,
  };

  return {
    view,
    panning,
    zoomPercent: Math.round(view.k * 100),
    shellRef,
    svgRef,
    handlers,
    zoomBy,
    zoomAround,
    fit,
    reset,
    wasPan,
    transform: `translate(${view.x} ${view.y}) scale(${view.k})`,
  };
}

export type CanvasViewport = ReturnType<typeof useCanvasViewport>;
