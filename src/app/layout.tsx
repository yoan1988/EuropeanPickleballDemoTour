import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import "./globals.css";

const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-barlow",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://european-pickleball-demo-tour.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "European Pickleball Demo Tour | Test the Best Paddles in Europe",
    template: "%s | European Pickleball Demo Tour",
  },
  description:
    "The European Pickleball Demo Tour brings paddles from leading international brands to tournaments, Opens and clubs across Europe. Free for players, at tournaments and clubs across Europe.",
  keywords: [
    "European Pickleball Demo Tour",
    "pickleball paddle demo",
    "test pickleball paddles",
    "pickleball Europe",
    "pickleball events",
    "JOOLA",
    "Selkirk",
    "CRBN",
    "Paddletek",
    "Gearbox",
    "AIREO",
  ],
  openGraph: {
    type: "website",
    locale: "en_GB",
    url: siteUrl,
    siteName: "European Pickleball Demo Tour",
    title: "European Pickleball Demo Tour | Test the Best Paddles in Europe",
    description:
      "Test the latest pickleball paddles from leading international brands at tournaments, Opens and clubs across Europe. Free for players.",
    images: [{ url: "/images/hero-home.webp", width: 2400, height: 1466 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "European Pickleball Demo Tour | Test the Best Paddles in Europe",
    description:
      "Test the latest pickleball paddles from leading international brands across Europe. Free for players.",
    images: ["/images/hero-home.webp"],
  },
  icons: {
    icon: "/icon.png",
    shortcut: "/icon.png",
    apple: "/icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a1f3c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${barlow.variable} ${inter.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
