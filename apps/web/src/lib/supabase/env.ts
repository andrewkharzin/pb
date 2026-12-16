/**
 * Читает публичные переменные Supabase динамически, чтобы серверные
 * компоненты и middleware не «запекали» значение на этапе сборки.
 */
export function getSupabaseEnv() {
  const url = process.env["NEXT_PUBLIC_SUPABASE_URL"];
  const anonKey = process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"];

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY",
    );
  }

  return { url, anonKey };
}

export function hasSupabaseEnv() {
  return Boolean(
    process.env["NEXT_PUBLIC_SUPABASE_URL"] &&
      process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"],
  );
}
