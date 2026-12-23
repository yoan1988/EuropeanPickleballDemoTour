import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Barlow_Condensed, Inter } from "next/font/google";
import "./globals.css";
import { getUiMessages } from "@/lib/i18n";
import { makeTranslator } from "@/lib/i18n-shared";

const barlow = Barlow_Condensed({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"],
  variable: "--font-barlow",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "latin-ext", "cyrillic", "greek"],
  variable: "--font-inter",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://european-pickleball-demo-tour.vercel.app";

export async function generateMetadata(): Promise<Metadata> {
  const t = makeTranslator(await getUiMessages("en"));
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: t("meta.home.title"),
      template: `%s | ${t("site.name")}`,
    },
    description: t("meta.home.description"),
    icons: {
      icon: "/icon.png",
      shortcut: "/icon.png",
      apple: "/icon.png",
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0a1f3c",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const requestHeaders = await headers();
  const lang = requestHeaders.get("x-locale") || "en";
  return (
    <html lang={lang} className={`${barlow.variable} ${inter.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
