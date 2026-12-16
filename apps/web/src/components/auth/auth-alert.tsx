import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type AuthAlertProps = {
  variant?: "error" | "success" | "info";
  children: React.ReactNode;
  className?: string;
};

const styles = {
  error: {
    wrapper:
      "border-rose-400/25 bg-rose-500/10 text-rose-100",
    icon: "text-rose-300",
    Icon: AlertCircle,
  },
  success: {
    wrapper:
      "border-emerald-400/25 bg-emerald-500/10 text-emerald-100",
    icon: "text-emerald-300",
    Icon: CheckCircle2,
  },
  info: {
    wrapper: "border-cyan-400/25 bg-cyan-500/10 text-cyan-100",
    icon: "text-cyan-300",
    Icon: Info,
  },
};

export function AuthAlert({
  variant = "error",
  children,
  className,
}: AuthAlertProps) {
  const { wrapper, icon, Icon } = styles[variant];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-xl border px-3.5 py-3 text-sm leading-5",
        wrapper,
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", icon)} />
      <span>{children}</span>
    </div>
  );
}
