import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Project Brain",
  description:
    "Граф задач, кода и документации с AI-диспетчером и генерацией портфолио.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="antialiased">{children}</body>
    </html>
  );
}
