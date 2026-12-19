import { SiteBackdrop } from "./site-backdrop";
import { SiteFooter } from "./site-footer";
import { SiteHeader, type SiteNavHref } from "./site-header";

/**
 * Общий каркас публичных страниц: ambient-фон, единая шапка, контент и подвал.
 */
export function SiteShell({
  children,
  active,
  headerAction,
  footer = true,
}: {
  children: React.ReactNode;
  active?: SiteNavHref;
  headerAction?: React.ReactNode;
  footer?: boolean;
}) {
  return (
    <div className="nf-shell nf-landing">
      <SiteBackdrop className="opacity-80" />
      <SiteHeader active={active} action={headerAction} />
      <main className="relative">{children}</main>
      {footer && <SiteFooter />}
    </div>
  );
}
