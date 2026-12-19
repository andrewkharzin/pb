import { cn } from "@/lib/utils";

/**
 * Единый ambient-фон для всех публичных страниц.
 * Инженерный «blueprint»: тихая точечная сетка вместо звёзд и небул.
 */
export function SiteBackdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("nf-ambient", className)}>
      <div className="absolute inset-0 nf-blueprint opacity-[0.05]" />
      <div className="absolute inset-0 nf-grid opacity-[0.35]" />
    </div>
  );
}
