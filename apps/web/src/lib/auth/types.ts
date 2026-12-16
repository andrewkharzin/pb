export type AuthActionState = {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  values?: {
    email?: string;
    displayName?: string;
  };
};

export const initialAuthState: AuthActionState = { status: "idle" };
