"use client";

import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { usePasswordVisibility } from "@/lib/hooks/use-password-visibility";
import { cn } from "@/lib/utils";
import { inputClassName } from "./field";

type PasswordInputProps = {
  id: string;
  name: string;
  autoComplete: string;
  placeholder?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  invalid?: boolean;
  describedBy?: string;
};

export function PasswordInput({
  id,
  name,
  autoComplete,
  placeholder = "Минимум 8 символов",
  defaultValue,
  value,
  onChange,
  invalid,
  describedBy,
}: PasswordInputProps) {
  const { visible, toggle } = usePasswordVisibility();

  return (
    <div className="relative">
      <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        defaultValue={defaultValue}
        value={value}
        onChange={onChange}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn(inputClassName, "pl-10 pr-11", invalid && "border-destructive/60")}
        required
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
        className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/20"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}
