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
  { label: "Слишком простой", color: "bg-rose-400", text: "text-rose-300" },
  { label: "Слабый", color: "bg-orange-400", text: "text-orange-300" },
  { label: "Средний", color: "bg-amber-300", text: "text-amber-200" },
  { label: "Хороший", color: "bg-cyan-300", text: "text-cyan-200" },
  { label: "Надёжный", color: "bg-emerald-400", text: "text-emerald-300" },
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
              index < score ? level.color : "bg-white/10",
            )}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className={cn("font-medium", level.text)}>{level.label}</span>
        <span className="text-slate-500">
          {checks.filter((check) => check.test(password)).length}/4 условий
        </span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
        {checks.map((check) => {
          const passed = check.test(password);
          return (
            <span
              key={check.label}
              className={cn(passed ? "text-slate-300" : "text-slate-500")}
            >
              {passed ? "✓" : "•"} {check.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
