import type { Metadata } from "next";
import { Exo_2, Inter, Orbitron } from "next/font/google";
import { OnboardingProvider } from "@/lib/onboarding/store";
import { ThemeProvider, themeScript } from "@/components/theme/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";
import { cn } from "@/lib/utils";

const inter = Inter({
  // latin-ext carries the ruble sign (₽) and other typographic currency glyphs.
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--font-sans",
  display: "swap",
});

// Sci-fi display face — supports cyrillic + latin for headings.
const exo = Exo_2({
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--font-display",
  display: "swap",
});

// Latin-only techno wordmark — used for the "NodiFly" brand.
const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-brand",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "NodiFly — граф контекста с AI-диспетчером",
    template: "%s — NodiFly",
  },
  description:
    "NodiFly — операционная система контекста: задачи, код, документация и портфолио в одном графе, с AI-диспетчером, guardrails и Git-автолинковкой.",
  applicationName: "NodiFly",
  openGraph: {
    title: "NodiFly — граф контекста с AI-диспетчером",
    description:
      "Задачи, код, документация и портфолио живут в едином связном графе. AI работает с подграфом проекта, а не с отдельной карточкой.",
    siteName: "NodiFly",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={cn(inter.variable, exo.variable, orbitron.variable)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        <ThemeProvider>
          <OnboardingProvider>
            <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
          </OnboardingProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
