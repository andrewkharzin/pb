"use client";

import { Badge } from "@/components/ui/badge";
import type { MapTone } from "@/lib/project/map";
import type { PulseMember, PulsePresenceStatus } from "@/lib/collab/model";
import { cn } from "@/lib/utils";

export type ToneVariant = "default" | "cyan" | "violet" | "emerald" | "amber" | "rose" | "slate";

export function toneVariant(tone: MapTone | undefined): ToneVariant {
  if (!tone) return "default";
  if (tone === "indigo") return "violet";
  return tone;
}

const presenceDot: Record<PulsePresenceStatus, string> = {
  online: "bg-accent-emerald",
  focus: "bg-accent-cyan",
  away: "bg-muted-foreground/40",
  dnd: "bg-accent-rose",
};

export function StatusDot({
  status,
  className,
}: {
  status: PulsePresenceStatus;
  className?: string;
}) {
  return (
    <span
      aria-label={status}
      className={cn(
        "inline-block size-2 shrink-0 rounded-full",
        presenceDot[status],
        status === "focus" && "animate-pulse",
        className,
      )}
    />
  );
}

export function PulseAvatar({
  member,
  size = "md",
  className,
}: {
  member: PulseMember;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: "size-6 text-[9px]",
    md: "size-8 text-[10px]",
    lg: "size-10 text-xs",
  };
  return (
    <span
      title={member.name}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-lg bg-gradient-to-br font-medium text-white shadow-sm",
        member.color,
        sizes[size],
        className,
      )}
    >
      {member.initials}
      <StatusDot
        status={member.status}
        className="absolute -right-0.5 -bottom-0.5 size-2 ring-2 ring-card"
      />
    </span>
  );
}

export function SectionTitle({
  icon,
  title,
  hint,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <h2 className="flex items-center gap-1.5 text-sm font-medium tracking-tight text-foreground">
          {icon}
          {title}
        </h2>
        {hint && (
          <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function ToneBadge({
  tone,
  children,
  className,
}: {
  tone?: MapTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Badge variant={toneVariant(tone)} className={className}>
      {children}
    </Badge>
  );
}
