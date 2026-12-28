"use client";

import { useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import { analyticsAllowed, readCookieConsent } from "@/lib/cookie-consent";

export default function SiteAnalytics() {
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);
  const isPrivate = pathname.startsWith("/admin") || pathname.startsWith("/brand-portal");

  useEffect(() => {
    const sync = () => setAllowed(analyticsAllowed(readCookieConsent()));
    sync();
    window.addEventListener("pdt:consent-change", sync);
    return () => window.removeEventListener("pdt:consent-change", sync);
  }, []);

  if (isPrivate || !allowed) return null;
  return <Analytics />;
}
