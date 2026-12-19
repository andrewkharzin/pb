import type { DemoUser } from "@/lib/demo/users";
import { cn } from "@/lib/utils";

const sizes = {
  xs: "size-6 text-[9px]",
  sm: "size-8 text-[10px]",
  md: "size-10 text-xs",
  lg: "size-14 text-sm",
  xl: "size-20 text-xl sm:size-24 sm:text-2xl",
};

/**
 * Squircle monogram — restrained graphite container, no acid fills.
 * The accent shows up only as a 2px micro-node / online dot.
 */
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
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        title={user.name}
        className={cn(
          "inline-flex items-center justify-center rounded-lg border border-border bg-surface-2 font-medium text-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]",
          sizes[size],
        )}
      >
        {user.initials}
      </span>
      {online && (
        <span
          aria-label="Онлайн"
          title="Онлайн"
          className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-background bg-accent-emerald"
        />
      )}
    </span>
  );
}
