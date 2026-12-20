"use client";

import { ArrowRight, Mail, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/types";
import { cn } from "@/lib/utils";
import { AuthAlert } from "./auth-alert";
import { Field, inputClassName } from "./field";
import { OAuthButtons } from "./oauth-buttons";
import { PasswordInput } from "./password-input";
import { SubmitButton } from "./submit-button";

type LoginFormProps = {
  notice?: string;
  error?: string;
  next?: string;
};

export function LoginForm({ notice, error, next }: LoginFormProps) {
  const [state, formAction] = useActionState(loginAction, initialAuthState);

  const emailError = state.fieldErrors?.email;
  const passwordError = state.fieldErrors?.password;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? "/dashboard"} />

      {error && <AuthAlert variant="error">{error}</AuthAlert>}
      {notice && <AuthAlert variant="success">{notice}</AuthAlert>}
      {state.status === "error" && state.message && (
        <AuthAlert variant="error">{state.message}</AuthAlert>
      )}

      <OAuthButtons next={next} />

      <Field label="Email" htmlFor="email" error={emailError}>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@company.com"
            defaultValue={state.values?.email}
            aria-invalid={Boolean(emailError) || undefined}
            aria-describedby={emailError ? "email-error" : undefined}
            className={cn(
              inputClassName,
              "pl-10",
              emailError && "border-destructive/60",
            )}
            required
          />
        </div>
      </Field>

      <Field label="Пароль" htmlFor="password" error={passwordError}>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          placeholder="Ваш пароль"
          invalid={Boolean(passwordError)}
          describedBy={passwordError ? "password-error" : undefined}
        />
      </Field>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5" />
          Защищено Supabase Auth
        </span>
        <Link
          href="/register"
          className="font-medium text-foreground/90 transition hover:text-muted-foreground"
        >
          Создать аккаунт
        </Link>
      </div>

      <SubmitButton pendingLabel="Входим…">
        Войти
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </SubmitButton>
    </form>
  );
}
