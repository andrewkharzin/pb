import {
  GitBranch,
  Network,
  Rocket,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AuthBackground } from "./auth-background";

type AuthShellProps = {
  mode: "login" | "register";
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
};

const features = [
  {
    icon: Network,
    title: "Граф контекста",
    text: "Задачи, код и доки связаны в один подграф.",
  },
  {
    icon: Sparkles,
    title: "AI-диспетчер",
    text: "Проверяет инварианты и запускает флоу.",
  },
  {
    icon: GitBranch,
    title: "Git sync",
    text: "Коммиты и MR сами привязываются к задачам.",
  },
  {
    icon: Rocket,
    title: "Portfolio Forge",
    text: "Портфолио собирается из реальных артефактов.",
  },
];

export function AuthShell({
  mode,
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  return (
      <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <AuthBackground />

      <div className="relative mx-auto grid min-h-screen w-full max-w-7xl lg:grid-cols-[1.06fr_0.94fr]">
        <aside className="hidden flex-col justify-between p-10 lg:flex xl:p-14">
          <Logo />

          <div className="max-w-xl py-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/[0.06] px-3 py-1 text-xs font-medium text-accent-cyan">
              <Sparkles className="size-3.5" />
              AI-native project operating system
            </div>

            <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight xl:text-5xl">
              Задачи, код и документация —{" "}
              <span className="text-primary">в одном графе.</span>
            </h1>

            <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground">
              Project Brain — рабочее пространство, где AI видит контекст всего
              проекта, а не отдельной карточки.
            </p>

            <div className="mt-9 grid max-w-lg grid-cols-2 gap-3">
              {features.map(({ icon: Icon, title: featureTitle, text }) => (
                <div
                  key={featureTitle}
                  className="rounded-2xl border border-border bg-card/50 p-4 backdrop-blur-sm"
                >
                  <Icon className="size-4 text-accent-cyan" />
                  <p className="mt-3 text-sm font-medium text-foreground">
                    {featureTitle}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>

            <div className="relative mt-10 max-w-md rotate-[-1.5deg] rounded-2xl border border-border bg-card/80 p-4 shadow-lg shadow-black/5 backdrop-blur">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono text-muted-foreground">BRAIN-42</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-accent-cyan">
                  <span className="size-1.5 rounded-full bg-primary" />
                  In progress
                </span>
              </div>
              <p className="mt-2.5 text-sm font-medium text-foreground">
                Подключить Gitea webhooks
              </p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted/60">
                <div className="h-full w-[68%] rounded-full bg-primary" />
              </div>
              <div className="mt-4 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>2 коммита · 1 MR</span>
                <div className="flex -space-x-1.5">
                  <span className="size-5 rounded-full border-2 border-card bg-gradient-to-br from-cyan-300 to-blue-500" />
                  <span className="size-5 rounded-full border-2 border-card bg-gradient-to-br from-violet-300 to-fuchsia-500" />
                  <span className="flex size-5 items-center justify-center rounded-full border-2 border-card bg-muted text-[8px] text-muted-foreground">
                    +2
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 text-muted-foreground" />
            Supabase Auth · RLS · Vault
          </div>
        </aside>

        <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
          <div className="w-full max-w-[27rem]">
            <div className="mb-8 flex justify-center lg:hidden">
              <Logo />
            </div>

            <div className="relative">
              <div className="relative rounded-[1.75rem] border border-border bg-card/85 p-6 shadow-xl shadow-black/[0.04] backdrop-blur-xl sm:p-8">
                <div className="mb-7">
                  <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-accent-cyan">
                    {mode === "login" ? "С возвращением" : "Новый аккаунт"}
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                    {title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {subtitle}
                  </p>
                </div>

                {children}
              </div>
            </div>

            <div className="mt-6 text-center text-sm text-muted-foreground">
              {footer}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
