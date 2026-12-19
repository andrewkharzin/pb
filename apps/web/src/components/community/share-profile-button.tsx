"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ShareProfileButton({ username }: { username: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  async function share() {
    const url = `${window.location.origin}/u/${username}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Профиль @${username} в NodiFly`, url });
      } else {
        await navigator.clipboard.writeText(url);
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // буфер недоступен — просто покажем подтверждение
      }
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={share}
      className="rounded-xl"
      aria-live="polite"
    >
      <span key={copied ? "copied" : "share"} className="nf-pop inline-flex items-center gap-1.5">
        {copied ? (
          <>
            <Check className="text-accent-emerald" />
            Ссылка скопирована
          </>
        ) : (
          <>
            <Share2 />
            Поделиться
          </>
        )}
      </span>
    </Button>
  );
}
