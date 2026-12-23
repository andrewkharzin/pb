/**
 * Геометрия полотна: точки выхода связей на границе карточки и гладкие
 * кубические безье между ними — та же «проводная» кривая, что в редакторах
 * узлов, только с горизонтальными касательными.
 */

export type CanvasPoint = { x: number; y: number };

export type CanvasBounds = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

const round = (value: number) => Math.round(value * 10) / 10;

/** Пересечение отрезка «центр → центр» с границей прямоугольника узла. */
export function rectAnchor(
  source: CanvasPoint,
  target: CanvasPoint,
  halfW: number,
  halfH: number,
) {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  if (dx === 0 && dy === 0) {
    return {
      x1: source.x + halfW,
      y1: source.y,
      x2: target.x - halfW,
      y2: target.y,
    };
  }
  const tx = dx === 0 ? Number.POSITIVE_INFINITY : halfW / Math.abs(dx);
  const ty = dy === 0 ? Number.POSITIVE_INFINITY : halfH / Math.abs(dy);
  const t = Math.min(tx, ty);
  return {
    x1: source.x + dx * t,
    y1: source.y + dy * t,
    x2: target.x - dx * t,
    y2: target.y - dy * t,
  };
}

export type Wire = {
  path: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  midX: number;
  midY: number;
};

/** Провод-кривая между двумя узлами карточного размера. */
export function wire(
  source: CanvasPoint,
  target: CanvasPoint,
  halfW: number,
  halfH: number,
): Wire {
  const { x1, y1, x2, y2 } = rectAnchor(source, target, halfW, halfH);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  const bend = Math.max(30, Math.min(160, length * 0.42));
  const dir = dx >= 0 ? 1 : -1;
  const c1x = x1 + bend * dir;
  const c1y = y1 + dy * 0.18;
  const c2x = x2 - bend * dir;
  const c2y = y2 - dy * 0.18;
  // Точка кривой при t = 0.5 — для подписи связи.
  const midX = (x1 + 3 * c1x + 3 * c2x + x2) / 8;
  const midY = (y1 + 3 * c1y + 3 * c2y + y2) / 8;

  return {
    path: `M ${round(x1)} ${round(y1)} C ${round(c1x)} ${round(c1y)} ${round(c2x)} ${round(c2y)} ${round(x2)} ${round(y2)}`,
    x1: round(x1),
    y1: round(y1),
    x2: round(x2),
    y2: round(y2),
    midX: round(midX),
    midY: round(midY),
  };
}

export function boundsOf(
  points: CanvasPoint[],
  halfW: number,
  halfH: number,
): CanvasBounds {
  if (points.length === 0) {
    return { minX: 0, minY: 0, maxX: halfW * 4, maxY: halfH * 4 };
  }
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const point of points) {
    minX = Math.min(minX, point.x - halfW);
    minY = Math.min(minY, point.y - halfH);
    maxX = Math.max(maxX, point.x + halfW);
    maxY = Math.max(maxY, point.y + halfH);
  }
  return { minX, minY, maxX, maxY };
}

export function unionBounds(list: CanvasBounds[]): CanvasBounds {
  if (list.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }
  return list.reduce((acc, bounds) => ({
    minX: Math.min(acc.minX, bounds.minX),
    minY: Math.min(acc.minY, bounds.minY),
    maxX: Math.max(acc.maxX, bounds.maxX),
    maxY: Math.max(acc.maxY, bounds.maxY),
  }));
}
