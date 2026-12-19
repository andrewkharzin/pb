import type { DemoPerson } from "@/lib/demo/data";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "size-6 text-[9px]",
  md: "size-8 text-[10px]",
  lg: "size-10 text-xs",
};

export function Avatar({
  person,
  size = "md",
  className,
}: {
  person: DemoPerson;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      title={person.name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-gradient-to-br font-semibold text-primary-foreground",
        person.color,
        sizes[size],
        className,
      )}
    >
      {person.initials}
    </span>
  );
}
