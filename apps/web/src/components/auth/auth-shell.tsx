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
    <div className="relative min-h-screen overflow-hidden bg-[#05070c] text-white">
      <AuthBackground />

      <div className="relative mx-auto grid min-h-screen w-full max-w-7xl lg:grid-cols-[1.06fr_0.94fr]">
        <aside className="hidden flex-col justify-between p-10 lg:flex xl:p-14">
          <Logo />

          <div className="max-w-xl py-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[0.07] px-3 py-1 text-xs font-medium text-cyan-200">
              <Sparkles className="size-3.5" />
              AI-native project operating system
            </div>

            <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight xl:text-5xl">
              Задачи, код и документация —{" "}
              <span className="bg-gradient-to-r from-cyan-300 via-cyan-200 to-violet-300 bg-clip-text text-transparent">
                в одном графе.
              </span>
            </h1>

            <p className="mt-5 max-w-lg text-base leading-7 text-slate-400">
              Project Brain — рабочее пространство, где AI видит контекст всего
              проекта, а не отдельной карточки.
            </p>

            <div className="mt-9 grid max-w-lg grid-cols-2 gap-3">
              {features.map(({ icon: Icon, title: featureTitle, text }) => (
                <div
                  key={featureTitle}
                  className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 backdrop-blur-sm"
                >
                  <Icon className="size-4 text-cyan-300" />
                  <p className="mt-3 text-sm font-medium text-slate-100">
                    {featureTitle}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{text}</p>
                </div>
              ))}
            </div>

            <div className="relative mt-10 max-w-md rotate-[-1.5deg] rounded-2xl border border-white/10 bg-[#0a0f18]/80 p-4 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono text-slate-500">BRAIN-42</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2 py-0.5 text-cyan-300">
                  <span className="size-1.5 rounded-full bg-cyan-300" />
                  In progress
                </span>
              </div>
              <p className="mt-2.5 text-sm font-medium text-slate-100">
                Подключить Gitea webhooks
              </p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-cyan-400 to-violet-400" />
              </div>
              <div className="mt-4 flex items-center justify-between text-[11px] text-slate-500">
                <span>2 коммита · 1 MR</span>
                <div className="flex -space-x-1.5">
                  <span className="size-5 rounded-full border border-[#0a0f18] bg-gradient-to-br from-cyan-300 to-blue-500" />
                  <span className="size-5 rounded-full border border-[#0a0f18] bg-gradient-to-br from-violet-300 to-fuchsia-500" />
                  <span className="flex size-5 items-center justify-center rounded-full border border-[#0a0f18] bg-slate-800 text-[8px] text-slate-400">
                    +2
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="size-3.5 text-slate-400" />
            Supabase Auth · RLS · Vault
          </div>
        </aside>

        <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
          <div className="w-full max-w-[27rem]">
            <div className="mb-8 flex justify-center lg:hidden">
              <Logo />
            </div>

            <div className="relative">
              <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-cyan-400/10 via-transparent to-violet-500/10 blur-2xl" />

              <div className="relative rounded-[1.75rem] border border-white/10 bg-[#0a0f18]/85 p-6 shadow-[0_40px_120px_-40px_rgba(0,0,0,1)] backdrop-blur-xl sm:p-8">
                <div className="mb-7">
                  <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-cyan-300">
                    {mode === "login" ? "С возвращением" : "Новый аккаунт"}
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                    {title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    {subtitle}
                  </p>
                </div>

                {children}
              </div>
            </div>

            <div className="mt-6 text-center text-sm text-slate-400">
              {footer}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
