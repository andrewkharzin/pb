import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type AuthAlertProps = {
  variant?: "error" | "success" | "info";
  children: React.ReactNode;
  className?: string;
};

const styles = {
  error: {
    wrapper: "border-accent-rose/25 bg-accent-rose/10 text-accent-rose",
    icon: "text-accent-rose",
    Icon: AlertCircle,
  },
  success: {
    wrapper: "border-accent-emerald/25 bg-accent-emerald/10 text-accent-emerald",
    icon: "text-accent-emerald",
    Icon: CheckCircle2,
  },
  info: {
    wrapper: "border-accent-cyan/25 bg-accent-cyan/10 text-accent-cyan",
    icon: "text-accent-cyan",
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
