"use client";

import { Globe } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { replaceLocaleInPath } from "@/lib/i18n-shared";

export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, languages, t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const selected =
    languages.find((language) => language.code === locale)?.native_name ?? locale;

  const onChange = (code: string) => {
    document.cookie = `NEXT_LOCALE=${encodeURIComponent(code)}; path=/; max-age=31536000; samesite=lax`;
    const nextPath = replaceLocaleInPath(pathname, code);
    window.dispatchEvent(new CustomEvent("pdt:nav-lock"));
    router.push(`${nextPath}${window.location.search}${window.location.hash}`, {
      scroll: false,
    });
  };

  return (
    <label
      className={`inline-flex shrink-0 items-center gap-1 bg-transparent text-navy ${
        compact ? "h-10 px-0.5" : "h-11 px-2"
      }`}
    >
      <Globe size={16} strokeWidth={2.4} className="shrink-0 text-brand-ink" aria-hidden="true" />
      <span className="sr-only">{t("common.switchLanguage")}</span>
      <span className="relative inline-flex items-center">
        <span
          aria-hidden="true"
          className="invisible whitespace-nowrap py-1 pl-0.5 pr-2 font-display text-[0.92rem] font-700 uppercase leading-none tracking-[0.07em]"
        >
          {selected}
        </span>
        <select
          value={locale}
          onChange={(event) => onChange(event.target.value)}
          aria-label={t("common.language")}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none border-0 bg-transparent py-1 pl-0.5 pr-2 text-right font-display text-[0.92rem] font-700 uppercase leading-none tracking-[0.07em] text-navy outline-none"
        >
          {languages.map((language) => (
            <option key={language.code} value={language.code} lang={language.locale}>
              {language.native_name}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}
