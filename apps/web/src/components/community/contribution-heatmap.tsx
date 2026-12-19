"use client";

import { useMemo, useState } from "react";
import { Flame } from "lucide-react";
import {
  buildContributions,
  contributionDate,
  contributionTotal,
  CONTRIBUTION_CELLS,
  CONTRIBUTION_TODAY_INDEX,
  type UserAccent,
} from "@/lib/demo/users";
import { cn } from "@/lib/utils";
import { accentClasses } from "./accent";

const MONTHS = [
  "янв",
  "фев",
  "мар",
  "апр",
  "май",
  "июн",
  "июл",
  "авг",
  "сен",
  "окт",
  "ноя",
  "дек",
];

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function plural(count: number, forms: [string, string, string]) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

function cellBackground(level: number, cssVar: string) {
  if (level <= 0) {
    return "color-mix(in oklab, var(--muted-foreground) 14%, transparent)";
  }
  const percentages = [0, 26, 46, 70, 100];
  return `color-mix(in oklab, ${cssVar} ${percentages[level]}%, transparent)`;
}

export function ContributionHeatmap({
  seed,
  intensity,
  accent,
  streak,
}: {
  seed: number;
  intensity: number;
  accent: UserAccent;
  streak: { current: number; longest: number };
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const cells = useMemo(
    () => buildContributions(seed, intensity),
    [seed, intensity],
  );
  const cssVar = accentClasses[accent].cssVar;
  const total = useMemo(() => contributionTotal(cells), [cells]);

  const monthLabels = useMemo(() => {
    let previousMonth = -1;
    return Array.from({ length: 53 }, (_, week) => {
      const month = contributionDate(week * 7).getUTCMonth();
      if (month !== previousMonth) {
        previousMonth = month;
        return MONTHS[month];
      }
      return null;
    });
  }, []);

  const hoveredDate =
    hovered !== null ? dateFormatter.format(contributionDate(hovered)) : null;
  const hoveredCount = hovered !== null ? cells[hovered] * 2 : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold tracking-tight text-foreground">
            График вклада
          </h3>
          <p className="mt-1 min-h-5 text-xs text-muted-foreground" aria-live="polite">
            {hovered !== null ? (
              <>
                <span className="font-medium text-foreground">{hoveredCount}</span>{" "}
                {plural(hoveredCount, ["вклад", "вклада", "вкладов"])} ·{" "}
                {hoveredDate}
              </>
            ) : (
              <>
                <span className="font-medium text-foreground">
                  {total.toLocaleString("ru-RU")}
                </span>{" "}
                {plural(total, ["вклад", "вклада", "вкладов"])} за последние 12
                месяцев
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-amber/25 bg-accent-amber/10 px-2.5 py-1 text-accent-amber">
            <Flame className="size-3" />
            Серия {streak.current} {plural(streak.current, ["день", "дня", "дней"])}
          </span>
          <span className="hidden rounded-full border border-border bg-muted/30 px-2.5 py-1 sm:inline-flex">
            Рекорд {streak.longest}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2 nf-no-scrollbar">
        <div
          className="min-w-max"
          role="img"
          aria-label={`График вклада: ${total} вкладов за год, текущая серия ${streak.current} дней`}
        >
          <div className="flex gap-[3px] pl-[26px]">
            <div className="grid grid-cols-[repeat(53,10px)] gap-[3px]">
              {monthLabels.map((label, week) => (
                <span
                  key={week}
                  className="h-3.5 text-[9px] leading-none text-muted-foreground/80"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-1 flex gap-[3px]">
            <div
              aria-hidden
              className="grid grid-rows-7 gap-[3px] pr-1 text-right text-[9px] leading-[10px] text-muted-foreground/70"
            >
              <span>Пн</span>
              <span />
              <span>Ср</span>
              <span />
              <span>Пт</span>
              <span />
              <span />
            </div>

            <div
              aria-hidden
              className="grid grid-flow-col grid-rows-7 gap-[3px]"
            >
              {cells.slice(0, CONTRIBUTION_CELLS).map((level, index) => {
                const isFuture = index > CONTRIBUTION_TODAY_INDEX;
                return (
                  <span
                    key={index}
                    title={
                      isFuture
                        ? undefined
                        : `${dateFormatter.format(contributionDate(index))}: ${
                            level * 2
                          } ${plural(level * 2, ["вклад", "вклада", "вкладов"])}`
                    }
                    onMouseEnter={() => !isFuture && setHovered(index)}
                    onMouseLeave={() => setHovered(null)}
                    className={cn(
                      "nf-heat-cell size-[10px] rounded-[3px] transition-transform duration-150 hover:z-10 hover:scale-125",
                      hovered === index && "ring-1 ring-foreground/60",
                      isFuture && "opacity-30",
                    )}
                    style={{
                      backgroundColor: cellBackground(level, cssVar),
                      animationDelay: `${Math.min(index * 1.5, 700)}ms`,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
        <span>Каждый квадрат — день. Наведите, чтобы увидеть дату.</span>
        <div className="flex items-center gap-1.5">
          <span>Меньше</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span
              key={level}
              aria-hidden
              className="size-[10px] rounded-[3px]"
              style={{ backgroundColor: cellBackground(level, cssVar) }}
            />
          ))}
          <span>Больше</span>
        </div>
      </div>
    </div>
  );
}
