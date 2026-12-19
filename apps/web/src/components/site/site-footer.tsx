import Link from "next/link";
import { Logo } from "@/components/brand/logo";

const links = [
  { href: "/", label: "Главная" },
  { href: "/why", label: "Почему мы" },
  { href: "/u", label: "Люди" },
  { href: "/leaderboard", label: "Рейтинг" },
  { href: "/portfolio/demo", label: "Демо-портфолио" },
  { href: "/dashboard", label: "Демо" },
];

export function SiteFooter() {
  return (
    <footer className="relative border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-7 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <Logo brand compact href="/" />
          <span>NodiFly · граф задач, кода и документации</span>
        </div>
        <nav
          aria-label="Навигация в подвале"
          className="flex flex-wrap items-center gap-x-5 gap-y-2"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
