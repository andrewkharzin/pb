import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Регистрация",
  description: "Создайте аккаунт NodiFly.",
};

type RegisterPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function RegisterPage({
  searchParams,
}: RegisterPageProps) {
  const params = await searchParams;
  const errorCode = first(params.error);
  const error =
    errorCode === "auth"
      ? "Ссылка подтверждения недействительна или устарела."
      : errorCode === "oauth"
        ? "Не удалось войти через провайдера. Попробуйте ещё раз или зарегистрируйтесь по email."
        : undefined;

  return (
    <AuthShell
      mode="register"
      title="Создайте аккаунт"
      subtitle="Первый шаг к рабочему пространству, где задачи и код живут вместе."
      footer={
        <>
          Уже есть аккаунт?{" "}
          <Link
            href="/login"
            className="font-medium text-foreground transition hover:text-muted-foreground"
          >
            Войти
          </Link>
        </>
      }
    >
      <RegisterForm error={error} />
    </AuthShell>
  );
}
