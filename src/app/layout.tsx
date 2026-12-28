import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Barlow_Condensed, Inter } from "next/font/google";
import "./globals.css";
import SiteAnalytics from "@/components/SiteAnalytics";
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
  "https://www.pickleballdemotour.com";

export async function generateMetadata(): Promise<Metadata> {
  const t = makeTranslator(await getUiMessages("en"));
  return {
    metadataBase: new URL(siteUrl),
    applicationName: t("site.name"),
    title: {
      default: t("meta.home.title"),
      template: `%s | ${t("site.name")}`,
    },
    description: t("meta.home.description"),
    manifest: "/manifest.webmanifest",
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
        ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
        : undefined,
    },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icon.png", type: "image/png", sizes: "256x256" },
        { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
        { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
      ],
      shortcut: "/icon.png",
      apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#112047",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const requestHeaders = await headers();
  const lang = requestHeaders.get("x-locale") || "en";
  return (
    <html lang={lang} dir={/^(ar|he|fa|ur)(-|$)/i.test(lang) ? "rtl" : "ltr"} className={`${barlow.variable} ${inter.variable}`}>
      <body className="font-sans antialiased">
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
