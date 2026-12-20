import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Вход",
  description: "Войдите в рабочее пространство NodiFly.",
};

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  const notice =
    first(params.registered) === "1"
      ? "Аккаунт создан. Если включено подтверждение email — проверьте почту и войдите."
      : undefined;

  const errorCode = first(params.error);

  const error =
    errorCode === "auth"
      ? "Ссылка подтверждения недействительна или устарела. Запросите новую или войдите заново."
      : errorCode === "oauth"
        ? "Не удалось войти через провайдера. Попробуйте ещё раз или войдите по email."
        : undefined;

  return (
    <AuthShell
      mode="login"
      title="Войдите в NodiFly"
      subtitle="Продолжите работу с графом задач, кодом и документацией."
      footer={
        <>
          Нет аккаунта?{" "}
          <Link
            href="/register"
            className="font-medium text-foreground transition hover:text-muted-foreground"
          >
            Создать бесплатно
          </Link>
        </>
      }
    >
      <LoginForm
        notice={notice}
        error={error}
        next={first(params.next)}
      />
    </AuthShell>
  );
}
