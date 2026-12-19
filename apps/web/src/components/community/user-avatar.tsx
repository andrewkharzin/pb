import type { DemoUser } from "@/lib/demo/users";
import { cn } from "@/lib/utils";
import { accentClasses } from "./accent";

const sizes = {
  xs: "size-6 text-[9px]",
  sm: "size-8 text-[10px]",
  md: "size-10 text-xs",
  lg: "size-14 text-sm",
  xl: "size-20 text-xl sm:size-24 sm:text-2xl",
};

export function UserAvatar({
  user,
  size = "md",
  className,
  online = false,
}: {
  user: Pick<DemoUser, "name" | "initials" | "accent"> & { username?: string };
  size?: keyof typeof sizes;
  className?: string;
  online?: boolean;
}) {
  const accent = accentClasses[user.accent];

  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        title={user.name}
        className={cn(
          "inline-flex items-center justify-center rounded-full border border-border bg-gradient-to-br font-semibold text-primary-foreground shadow-sm",
          accent.gradient,
          sizes[size],
        )}
      >
        {user.initials}
      </span>
      {online && (
        <span
          aria-label="Онлайн"
          title="Онлайн"
          className={cn(
            "nf-pulse-dot absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-background",
            accent.bg,
          )}
        />
      )}
    </span>
  );
}
