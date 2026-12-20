import type { Provider } from "@supabase/supabase-js";

/** Провайдеры, включённые в supabase/config.toml ([auth.external.*]). */
export const oauthProviders = [
  { id: "google", label: "Google" },
  { id: "github", label: "GitHub" },
] as const satisfies readonly { id: Provider; label: string }[];

export type OAuthProvider = (typeof oauthProviders)[number]["id"];

export function isOAuthProvider(value: string | undefined): value is OAuthProvider {
  return oauthProviders.some((provider) => provider.id === value);
}
