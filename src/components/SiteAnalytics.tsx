"use client";

import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";

export default function SiteAnalytics() {
  const pathname = usePathname();
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/brand-portal")
  ) {
    return null;
  }
  return <Analytics />;
}
