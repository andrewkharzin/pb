"use client";

import { cn } from "@/lib/utils";

type PasswordStrengthProps = {
  password: string;
};

const checks = [
  { label: "8+ символов", test: (value: string) => value.length >= 8 },
  { label: "Заглавная буква", test: (value: string) => /[A-ZА-ЯЁ]/.test(value) },
  { label: "Цифра", test: (value: string) => /\d/.test(value) },
  {
    label: "Спецсимвол",
    test: (value: string) => /[^A-Za-zА-Яа-яЁё0-9]/.test(value),
  },
];

const levels = [
  { label: "Слишком простой", color: "bg-accent-rose", text: "text-accent-rose" },
  { label: "Слабый", color: "bg-accent-rose/70", text: "text-accent-amber" },
  { label: "Средний", color: "bg-accent-amber", text: "text-accent-amber" },
  { label: "Хороший", color: "bg-accent-cyan", text: "text-accent-cyan" },
  { label: "Надёжный", color: "bg-accent-emerald", text: "text-accent-emerald" },
];

export function PasswordStrength({ password }: PasswordStrengthProps) {
  const score = checks.filter((check) => check.test(password)).length;
  const level = levels[score];

  if (!password) return null;

  return (
    <div className="space-y-2" aria-live="polite">
      <div className="flex gap-1.5">
        {Array.from({ length: 4 }).map((_, index) => (
          <span
            key={index}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors duration-300",
              index < score ? level.color : "bg-muted/60",
            )}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className={cn("font-medium", level.text)}>{level.label}</span>
        <span className="text-muted-foreground">
          {checks.filter((check) => check.test(password)).length}/4 условий
        </span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        {checks.map((check) => {
          const passed = check.test(password);
          return (
            <span
              key={check.label}
              className={cn(passed ? "text-foreground/90" : "text-muted-foreground")}
            >
              {passed ? "✓" : "•"} {check.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
