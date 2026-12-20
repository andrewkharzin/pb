import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type { DemoPerson } from "@/lib/demo/data";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

// Доступ зависит от cookies и runtime env — не пререндерим на этапе сборки.
export const dynamic = "force-dynamic";

function initialsFrom(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) return "NF";
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const demoMode = !hasSupabaseEnv();

  let person: DemoPerson = {
    name: "Алексей",
    initials: "АК",
    color: "from-surface-2 to-surface-hover",
  };
  let email = "demo@nodifly.dev";
  let username: string | undefined = "alexey";

  if (!demoMode) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) redirect("/login");

    const { data: profile } = await supabase
      .schema("identity")
      .from("profiles")
      .select("username, display_name")
      .eq("id", user.id)
      .maybeSingle();

    const name =
      profile?.display_name ?? user.email?.split("@")[0] ?? "коллега";

    person = {
      name,
      initials: initialsFrom(name),
      color: "from-surface-2 to-surface-hover",
    };
    email = user.email ?? "email скрыт";
    username = profile?.username ?? undefined;
  }

  return (
    <WorkspaceShell
      user={{ ...person, email, username }}
      demoMode={demoMode}
    >
      {children}
    </WorkspaceShell>
  );
}
