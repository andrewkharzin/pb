import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { ProfileAside } from "@/components/community/profile-aside";
import { ProfileHero } from "@/components/community/profile-hero";
import { ProfileTabs } from "@/components/community/profile-tabs";
import { SiteShell } from "@/components/site/site-shell";
import { demoUsers, getDemoUser } from "@/lib/demo/users";

type RouteProps = {
  params: Promise<{ username: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return demoUsers.map((user) => ({ username: user.username }));
}

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const { username } = await params;
  const user = getDemoUser(username);

  if (!user) {
    return { title: "Профиль не найден" };
  }

  return {
    title: `${user.name} — ${user.role}`,
    description: `${user.headline} ${user.bio}`,
    openGraph: {
      title: `${user.name} (@${user.username}) — NodiFly`,
      description: user.headline,
      type: "profile",
    },
  };
}

export default async function UserProfilePage({ params }: RouteProps) {
  const { username } = await params;
  const user = getDemoUser(username);

  if (!user) {
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: user.name,
    alternateName: `@${user.username}`,
    jobTitle: user.role,
    description: user.headline,
    email: user.email,
    url: `/u/${user.username}`,
    knowsAbout: user.skills,
    worksFor: { "@type": "Organization", name: user.company },
  };

  return (
    <SiteShell active="/u">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="nf-container py-8 sm:py-10">
        <nav
          aria-label="Хлебные крошки"
          className="mb-4 flex items-center gap-1.5 text-[11px] text-muted-foreground"
        >
          <Link href="/u" className="transition-colors hover:text-foreground">
            Люди
          </Link>
          <ChevronRight className="size-3 text-muted-foreground/50" />
          <Link
            href="/leaderboard"
            className="transition-colors hover:text-foreground"
          >
            Рейтинг
          </Link>
          <ChevronRight className="size-3 text-muted-foreground/50" />
          <span className="font-mono text-foreground/80">@{user.username}</span>
        </nav>

        <ProfileHero user={user} />

        <div className="mt-6 grid gap-6 lg:grid-cols-[290px_minmax(0,1fr)]">
          <div className="order-2 lg:order-1">
            <ProfileAside user={user} />
          </div>
          <div className="order-1 min-w-0 lg:order-2">
            <ProfileTabs user={user} />
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
