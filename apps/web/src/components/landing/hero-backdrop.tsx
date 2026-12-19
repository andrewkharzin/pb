"use client";

import { useEffect, useRef } from "react";

function createNode() {
  return { u: Math.random(), v: Math.random(), phase: Math.random() * Math.PI * 2, x: 0, y: 0, dx: 0, dy: 0 };
}

export function HeroBackdrop() {
  const root = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const graph = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = root.current;
    const plane = layer.current;
    const canvas = graph.current;
    const ctx = canvas?.getContext("2d");
    if (!host || !plane || !canvas || !ctx) return;

    const motion = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    const colors = getComputedStyle(host);
    let nodes: ReturnType<typeof createNode>[] = [];
    let width = 0, height = 0, offsetX = 0, offsetY = 0;
    let frame = 0, last = 0, time = 0;
    let visible = false;
    let pointer: PointerEvent | undefined;
    let pending = false;

    const resize = () => {
      if (!motion.matches) return;
      const ratio = Math.min(2, window.devicePixelRatio);
      width = plane.clientWidth;
      height = plane.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(88, Math.round(width * height / 21000));
      nodes = Array.from({ length: count }, (_, i) => nodes[i] ?? createNode());
    };

    const move = (event: PointerEvent) => {
      pointer = event;
      pending = true;
    };

    const draw = (now: number) => {
      time += Math.min(now - last, 50) / 1000;
      last = now;
      const bounds = host.getBoundingClientRect();
      const mx = pointer ? pointer.clientX - bounds.left : bounds.width / 2;
      const my = pointer ? pointer.clientY - bounds.top : bounds.height / 2;
      if (pending && pointer) {
        host.style.setProperty("--mx", `${pointer.clientX}px`);
        host.style.setProperty("--my", `${pointer.clientY}px`);
        pending = false;
      }
      const clamp = (n: number) => Math.max(-1, Math.min(1, n));
      offsetX += (8 * clamp(2 * mx / bounds.width - 1) - offsetX) * 0.06;
      offsetY += (8 * clamp(2 * my / bounds.height - 1) - offsetY) * 0.06;
      plane.style.transform = `translate3d(${offsetX}px,${offsetY}px,0)`;

      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = colors.getPropertyValue("--hero-spot");
      ctx.fillStyle = colors.getPropertyValue("--hero-node");
      ctx.beginPath();
      for (const [i, node] of nodes.entries()) {
        const x = node.u * width + Math.cos(time * 0.14 + node.phase) * 22;
        const y = node.v * height + Math.sin(time * 0.12 + node.phase) * 18;
        const dx = mx + 8 - offsetX - x;
        const dy = my + 8 - offsetY - y;
        const pull = pointer ? 0.2 * Math.max(0, 1 - Math.hypot(dx, dy) / 320) : 0;
        node.dx += (dx * pull - node.dx) * 0.02;
        node.dy += (dy * pull - node.dy) * 0.02;
        node.x = x + node.dx;
        node.y = y + node.dy;
        for (let j = 0; j < i; j++) {
          const other = nodes[j];
          if ((node.x - other.x) ** 2 + (node.y - other.y) ** 2 < 165 ** 2) {
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(other.x, other.y);
          }
        }
      }
      ctx.stroke();
      ctx.beginPath();
      for (const { x, y } of nodes) {
        ctx.moveTo(x + 2, y);
        ctx.arc(x, y, 2, 0, Math.PI * 2);
      }
      ctx.fill();
      frame = requestAnimationFrame(draw);
    };

    const pause = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
    const sync = () => {
      pause();
      if (!motion.matches) {
        canvas.width = 0;
        plane.style.transform = "";
        host.style.removeProperty("--mx");
        host.style.removeProperty("--my");
      } else if (visible && !document.hidden) {
        resize();
        window.addEventListener("pointermove", move, { passive: true });
        frame = requestAnimationFrame(draw);
      }
    };
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const size = new ResizeObserver(resize);
    size.observe(plane);
    visibility.observe(host);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      pause();
      visibility.disconnect();
      size.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [clip-path:inset(0)]">
      <div className="nf-hero-spot" />
      <div className="nf-hero-aurora" />
      <div ref={layer} className="absolute -inset-2">
        <div className="nf-blueprint absolute inset-0 opacity-[0.06]" />
        <canvas ref={graph} className="absolute inset-0 hidden size-full md:block" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-b from-transparent to-background" />
    </div>
  );
}
