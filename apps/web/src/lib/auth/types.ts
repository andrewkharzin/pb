import type { Provider } from "@supabase/supabase-js";
import type { OAuthProvider } from "./providers";

export type AuthActionState = {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  values?: {
    email?: string;
    displayName?: string;
    subdomain?: string;
  };
};

export const initialAuthState: AuthActionState = { status: "idle" };

export type OAuthActionState = {
  provider: OAuthProvider;
};

export function oauthAuthorizeUrl(
  url: string,
  redirectTo: string,
  provider: OAuthProvider,
) {
  const target = new URL("/auth/v1/authorize", url);
  target.searchParams.set("provider", provider as Provider);
  target.searchParams.set("redirect_to", redirectTo);

  return target.toString();
}
