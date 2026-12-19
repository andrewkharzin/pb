"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

function formatValue(value: number, format: "number" | "compact") {
  if (format === "compact") {
    return new Intl.NumberFormat("ru-RU", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  }
  return new Intl.NumberFormat("ru-RU").format(value);
}

export function AnimatedNumber({
  value,
  duration = 900,
  format = "number",
  prefix,
  suffix,
  className,
}: {
  value: number;
  duration?: number;
  format?: "number" | "compact";
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
      currentRef.current = value;
      setDisplay(value);
      return;
    }

    const from = currentRef.current;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (value - from) * eased;
      currentRef.current = next;
      setDisplay(Math.round(next));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        currentRef.current = value;
        setDisplay(value);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  const finalText = `${prefix ?? ""}${formatValue(value, format)}${suffix ?? ""}`;

  return (
    <span
      className={cn("tabular-nums", className)}
      aria-label={finalText}
      title={finalText}
    >
      <span aria-hidden>
        {prefix}
        {formatValue(display, format)}
        {suffix}
      </span>
    </span>
  );
}
