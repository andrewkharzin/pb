import { cn } from "@/lib/utils";

/**
 * Единый ambient-фон для всех публичных страниц:
 * звёздная пыль + небула акцентных цветов + тонкая нейросетевая сетка.
 */
export function SiteBackdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("nf-ambient", className)}>
      <div className="absolute inset-0 nf-stars opacity-40" />
      <div className="absolute inset-0 nf-nebula opacity-[0.22]" />
      <div className="absolute inset-0 nf-grid opacity-50" />
    </div>
  );
}
