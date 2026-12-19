"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "nf-following";
const CHANGE_EVENT = "nf-follow-change";

function readFollowing(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []);
  } catch {
    return new Set();
  }
}

function writeFollowing(next: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
  } catch {
    // private mode — состояние останется в памяти вкладки
  }
}

function useFollow(username: string) {
  const [following, setFollowing] = useState(false);

  useEffect(() => {
    const sync = () => setFollowing(readFollowing().has(username));
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, [username]);

  const toggle = useCallback(() => {
    const next = readFollowing();
    if (next.has(username)) next.delete(username);
    else next.add(username);
    writeFollowing(next);
    setFollowing(next.has(username));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [username]);

  return { following, toggle };
}

export function FollowButton({
  username,
  className,
  size = "default",
}: {
  username: string;
  className?: string;
  size?: "sm" | "default" | "lg";
}) {
  const { following, toggle } = useFollow(username);

  return (
    <Button
      type="button"
      variant={following ? "secondary" : "default"}
      size={size}
      aria-pressed={following}
      onClick={toggle}
      className={cn(
        "rounded-xl",
        following ? "border border-border" : "nf-glow",
        className,
      )}
    >
      <span key={following ? "following" : "follow"} className="nf-pop inline-flex items-center gap-1.5">
        {following ? (
          <>
            <Check className={size === "sm" ? "size-3.5 text-accent-emerald" : "size-4 text-accent-emerald"} />
            Вы подписаны
          </>
        ) : (
          <>
            <UserPlus className={size === "sm" ? "size-3.5" : "size-4"} />
            Подписаться
          </>
        )}
      </span>
    </Button>
  );
}

export function FollowerCount({
  username,
  base,
  format = "number",
}: {
  username: string;
  base: number;
  format?: "number" | "compact";
}) {
  const { following } = useFollow(username);
  const value = base + (following ? 1 : 0);
  const text =
    format === "compact"
      ? new Intl.NumberFormat("ru-RU", { notation: "compact", maximumFractionDigits: 1 }).format(value)
      : new Intl.NumberFormat("ru-RU").format(value);

  return <span className="tabular-nums">{text}</span>;
}
