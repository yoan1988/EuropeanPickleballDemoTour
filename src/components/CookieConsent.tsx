"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/I18nProvider";
import { localePath } from "@/lib/i18n-shared";
import {
  hasGlobalPrivacyControl,
  readCookieConsent,
  writeCookieConsent,
} from "@/lib/cookie-consent";

export default function CookieConsent() {
  const { locale, t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [gpc, setGpc] = useState(false);

  useEffect(() => {
    const sync = () => {
      const consent = readCookieConsent();
      setGpc(hasGlobalPrivacyControl());
      if (!consent) setVisible(true);
    };
    sync();
    const onOpen = () => setVisible(true);
    window.addEventListener("pdt:open-cookie-settings", onOpen);
    return () => window.removeEventListener("pdt:open-cookie-settings", onOpen);
  }, []);

  if (!visible) return null;

  const choose = (analytics: boolean) => {
    writeCookieConsent(analytics);
    setVisible(false);
  };

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-consent-title"
      className="fixed inset-x-4 bottom-4 z-[80] mx-auto max-w-3xl rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6 lg:inset-x-0 lg:bottom-0 lg:max-w-none lg:rounded-none lg:border-x-0 lg:border-b-0 lg:px-8"
    >
      <h2 id="cookie-consent-title" className="font-display text-xl font-800 uppercase text-navy">
        {t("cookies.banner.title")}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {t("cookies.banner.text")}{" "}
        <Link
          href={localePath(locale, "/cookies")}
          className="font-600 text-brand-ink underline underline-offset-2"
        >
          {t("cookies.title")}
        </Link>
      </p>
      {gpc && (
        <p className="mt-2 text-sm font-600 leading-relaxed text-navy">{t("cookies.banner.gpc")}</p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => choose(false)}
          className="btn btn-secondary btn-sm"
        >
          {t("cookies.banner.necessary")}
        </button>
        <button
          type="button"
          onClick={() => choose(true)}
          disabled={gpc}
          className="btn btn-ball btn-sm disabled:cursor-not-allowed disabled:opacity-60"
        >
          {t("cookies.banner.accept")}
        </button>
      </div>
    </section>
  );
}
