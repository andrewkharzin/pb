import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  ExternalLink,
  Link2,
  Mail,
  MapPin,
} from "lucide-react";
import type { DemoUser } from "@/lib/demo/users";

export function ProfileAside({ user }: { user: DemoUser }) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      <section className="nf-card p-5">
        <h2 className="nf-eyebrow mb-3">О себе</h2>
        <p className="text-sm leading-6 text-foreground/80">{user.bio}</p>

        <dl className="mt-5 space-y-3 text-xs">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/70" />
            <div>
              <dt className="text-muted-foreground">Локация</dt>
              <dd className="mt-0.5 text-foreground/90">{user.location}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Building2 className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/70" />
            <div>
              <dt className="text-muted-foreground">Команда</dt>
              <dd className="mt-0.5 text-foreground/90">{user.company}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Link2 className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/70" />
            <div>
              <dt className="text-muted-foreground">Сайт</dt>
              <dd className="mt-0.5">
                <a
                  href={`https://${user.website}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-foreground/85 transition-colors hover:text-foreground"
                >
                  {user.website}
                  <ExternalLink className="size-3" />
                </a>
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <CalendarDays className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/70" />
            <div>
              <dt className="text-muted-foreground">Участник с</dt>
              <dd className="mt-0.5 text-foreground/90">{user.joined}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Mail className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/70" />
            <div>
              <dt className="text-muted-foreground">Почта</dt>
              <dd className="mt-0.5">
                <a
                  href={`mailto:${user.email}`}
                  className="text-foreground/90 transition-colors hover:text-foreground"
                >
                  {user.email}
                </a>
              </dd>
            </div>
          </div>
        </dl>

        <div className="mt-5 flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-[11px] text-foreground/80">
          <span className="nf-pulse-dot size-1.5 rounded-full bg-accent-emerald" />
          {user.availability}
        </div>
      </section>

      <section className="nf-card p-5">
        <h2 className="nf-eyebrow mb-3">Навыки</h2>
        <div className="flex flex-wrap gap-1.5">
          {user.skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center rounded-md border border-border bg-surface-2 px-2 py-1 text-[11px] text-foreground/85"
            >
              {skill}
            </span>
          ))}
        </div>
      </section>

      <section className="nf-card p-5">
        <h2 className="nf-eyebrow mb-3">Организации</h2>
        <ul className="space-y-3">
          {user.organizations.map((organization) => (
            <li key={organization.name} className="flex items-center gap-3">
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 font-mono text-[10px] font-medium text-foreground/80"
              >
                {organization.name.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-foreground">
                  {organization.name}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {organization.role}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {user.portfolioSlug && (
        <section className="nf-card-interactive nf-card p-5">
          <div className="relative">
            <h2 className="nf-eyebrow mb-2">Публичное портфолио</h2>
            <p className="text-sm font-medium leading-6 text-foreground">
              Страница из доказательств: кейсы, метрики и связи с узлами графа.
            </p>
            <Link
              href={`/portfolio/demo/${user.portfolioSlug}`}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-accent-ink transition-colors hover:text-foreground"
            >
              Открыть портфолио
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </section>
      )}
    </aside>
  );
}
