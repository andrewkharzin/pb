"use client";

import { ArrowRight, Globe, Mail, UserRound } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { registerAction } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/types";
import { cn } from "@/lib/utils";
import { AuthAlert } from "./auth-alert";
import { Field, inputClassName } from "./field";
import { OAuthButtons } from "./oauth-buttons";
import { PasswordInput } from "./password-input";
import { PasswordStrength } from "./password-strength";
import { SubmitButton } from "./submit-button";

const FALLBACK_ROOT_DOMAIN = "nodifly.dev";

/** Корневой домен: на localhost берём хост целиком, в проде отбрасываем поддомен. */
function detectRootDomain() {
  if (typeof window === "undefined") return FALLBACK_ROOT_DOMAIN;

  const { hostname } = window.location;
  const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);

  if (hostname === "localhost" || isIpv4) return hostname;

  const parts = hostname.split(".");
  return parts.length > 2 ? parts.slice(1).join(".") : hostname;
}

type RegisterFormProps = {
  error?: string;
};

export function RegisterForm({ error }: RegisterFormProps) {
  const [state, formAction] = useActionState(registerAction, initialAuthState);
  const [password, setPassword] = useState("");
  const [rootDomain, setRootDomain] = useState(FALLBACK_ROOT_DOMAIN);

  useEffect(() => {
    setRootDomain(detectRootDomain());
  }, []);

  const displayNameError = state.fieldErrors?.displayName;
  const emailError = state.fieldErrors?.email;
  const passwordError = state.fieldErrors?.password;
  const confirmPasswordError = state.fieldErrors?.confirmPassword;
  const subdomainError = state.fieldErrors?.subdomain;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {error && <AuthAlert variant="error">{error}</AuthAlert>}
      {state.status === "error" && state.message && (
        <AuthAlert variant="error">{state.message}</AuthAlert>
      )}

      <OAuthButtons next="/onboarding" />

      <Field
        label="Как вас зовут?"
        htmlFor="displayName"
        error={displayNameError}
      >
        <div className="relative">
          <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="displayName"
            name="displayName"
            type="text"
            autoComplete="name"
            placeholder="Алексей"
            defaultValue={state.values?.displayName}
            aria-invalid={Boolean(displayNameError) || undefined}
            aria-describedby={displayNameError ? "displayName-error" : undefined}
            className={cn(
              inputClassName,
              "pl-10",
              displayNameError && "border-destructive/60",
            )}
            required
          />
        </div>
      </Field>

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

      <Field
        label="Поддомен"
        htmlFor="subdomain"
        error={subdomainError}
        hint="Необязательно: оставьте пустым — подберём автоматически"
      >
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Globe className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="subdomain"
              name="subdomain"
              type="text"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="voronov83"
              defaultValue={state.values?.subdomain}
              aria-invalid={Boolean(subdomainError) || undefined}
              aria-describedby={subdomainError ? "subdomain-error" : undefined}
              className={cn(
                inputClassName,
                "pl-10",
                subdomainError && "border-destructive/60",
              )}
            />
          </div>
          <span className="shrink-0 text-sm text-muted-foreground">
            .{rootDomain}
          </span>
        </div>
      </Field>

      <Field
        label="Пароль"
        htmlFor="password"
        error={passwordError}
        hint="Минимум 8 символов, заглавная буква и цифра."
      >
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          placeholder="Придумайте пароль"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          invalid={Boolean(passwordError)}
          describedBy={passwordError ? "password-error" : undefined}
        />
        <PasswordStrength password={password} />
      </Field>

      <Field
        label="Повторите пароль"
        htmlFor="confirmPassword"
        error={confirmPasswordError}
      >
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Ещё раз"
          invalid={Boolean(confirmPasswordError)}
          describedBy={
            confirmPasswordError ? "confirmPassword-error" : undefined
          }
        />
      </Field>

      <SubmitButton pendingLabel="Создаём аккаунт…">
        Создать аккаунт
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </SubmitButton>

      <p className="text-center text-[11px] leading-5 text-muted-foreground">
        Создавая аккаунт, вы соглашаетесь с правилами сервиса и политикой
        конфиденциальности.
      </p>

      <p className="text-center text-xs text-muted-foreground">
        Уже есть аккаунт?{" "}
        <Link
          href="/login"
          className="font-medium text-foreground transition hover:text-muted-foreground"
        >
          Войти
        </Link>
      </p>
    </form>
  );
}
