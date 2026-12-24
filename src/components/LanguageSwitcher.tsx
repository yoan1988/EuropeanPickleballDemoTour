"use client";

import { ChevronDown } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { replaceLocaleInPath } from "@/lib/i18n-shared";

export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, languages, t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();

  const onChange = (code: string) => {
    document.cookie = `NEXT_LOCALE=${encodeURIComponent(code)}; path=/; max-age=31536000; samesite=lax`;
    const nextPath = replaceLocaleInPath(pathname, code);
    window.dispatchEvent(new CustomEvent("pdt:nav-lock"));
    router.push(`${nextPath}${window.location.search}${window.location.hash}`, { scroll: false });
  };

  return (
    <label
      className={`relative inline-flex min-w-0 shrink-0 items-center bg-transparent text-navy ${
        compact ? "h-10 px-0.5 sm:px-2" : "h-11 px-2"
      }`}
    >
      <span className="sr-only">{t("common.switchLanguage")}</span>
      <select
        value={locale}
        onChange={(event) => onChange(event.target.value)}
        aria-label={t("common.language")}
        className={`min-w-0 cursor-pointer appearance-none truncate border-0 bg-transparent pr-6 font-display text-[0.92rem] font-700 uppercase leading-none tracking-[0.07em] text-navy outline-none ${
          compact
            ? "max-w-[5.6rem] sm:max-w-[7.75rem] lg:max-w-[6rem] xl:max-w-[8.5rem]"
            : "max-w-[8.5rem]"
        }`}
      >
        {languages.map((language) => (
          <option key={language.code} value={language.code} lang={language.locale}>
            {language.native_name}
          </option>
        ))}
      </select>
      <ChevronDown
        size={compact ? 19 : 20}
        strokeWidth={3.5}
        className="pointer-events-none absolute right-0 top-1/2 shrink-0 -translate-y-1/2 text-navy sm:right-2"
        aria-hidden="true"
      />
    </label>
  );
}
