"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ZodError } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv, hasSupabaseEnv } from "@/lib/supabase/env";
import { mapAuthError } from "./errors";
import { isOAuthProvider } from "./providers";
import { safeNextPath } from "./redirect";
import { loginSchema, registerSchema } from "./schemas";
import type { AuthActionState } from "./types";

async function resolveOrigin() {
  const requestHeaders = await headers();

  return (
    requestHeaders.get("origin") ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:3000"
  );
}

function toFieldErrors(error: ZodError): Record<string, string> {
  const result: Record<string, string> = {};

  for (const issue of error.issues) {
    const key = issue.path[0]?.toString();
    if (key && !result[key]) result[key] = issue.message;
  }

  return result;
}

export async function loginAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(formData.get("next"));

  const parsed = loginSchema.safeParse({ email, password });

  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: toFieldErrors(parsed.error),
      values: { email },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return {
      status: "error",
      message: mapAuthError(error.message),
      values: { email },
    };
  }

  redirect(next);
}

export async function registerAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const displayName = String(formData.get("displayName") ?? "");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const subdomain = String(formData.get("subdomain") ?? "");

  const parsed = registerSchema.safeParse({
    displayName,
    email,
    password,
    confirmPassword,
    subdomain,
  });

  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: toFieldErrors(parsed.error),
      values: { email, displayName, subdomain },
    };
  }

  const requestedSubdomain = parsed.data.subdomain;

  const origin = await resolveOrigin();

  // В демо-режиме (без Supabase) регистрация всё равно ведёт в онбординг.
  if (!hasSupabaseEnv()) {
    redirect("/onboarding");
  }

  const supabase = await createClient();

  // Поддомен выбирается в момент регистрации: заранее проверяем свободность,
  // чтобы не создавать аккаунт с занятым именем. Гонку закрывает unique-index.
  if (requestedSubdomain) {
    const { data: available, error: rpcError } = await supabase.rpc(
      "subdomain_available",
      { p_name: requestedSubdomain },
    );

    if (rpcError) {
      return {
        status: "error",
        message: mapAuthError(rpcError.message),
        values: { email, displayName, subdomain: requestedSubdomain },
      };
    }

    if (available === false) {
      return {
        status: "error",
        fieldErrors: {
          subdomain: `«${requestedSubdomain}.nodifly.dev» уже занят — выберите другое`,
        },
        values: { email, displayName, subdomain: requestedSubdomain },
      };
    }
  }

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: {
        display_name: parsed.data.displayName,
        ...(requestedSubdomain ? { subdomain: requestedSubdomain } : {}),
      },
    },
  });

  if (error) {
    return {
      status: "error",
      message: mapAuthError(error.message),
      values: { email, displayName, subdomain: requestedSubdomain },
    };
  }

  if (data.session) {
    redirect("/onboarding");
  }

  redirect("/login?registered=1");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/**
 * Вход/регистрация через OAuth (Google, GitHub).
 *
 * Редирект ручной (а не supabase.auth.signInWithOAuth): в server action нет
 * браузерного клиента, зато авторитетный Origin берётся из заголовков запроса,
 * а не из подделываемого ответа GoTrue.
 */
export async function oauthAction(formData: FormData): Promise<void> {
  const rawProvider = String(formData.get("provider") ?? "");
  const next = safeNextPath(formData.get("next"), "/dashboard");

  if (!hasSupabaseEnv() || !isOAuthProvider(rawProvider)) {
    redirect("/login?error=oauth");
  }

  const origin = await resolveOrigin();
  const callback = new URL("/auth/callback", origin);
  callback.searchParams.set("next", next);

  const { url } = getSupabaseEnv();
  const authorize = new URL("/auth/v1/authorize", url);
  authorize.searchParams.set("provider", rawProvider);
  authorize.searchParams.set("redirect_to", callback.toString());

  redirect(authorize.toString());
}
