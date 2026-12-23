"use client";

import { Globe } from "lucide-react";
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
    router.push(`${nextPath}${window.location.search}${window.location.hash}`);
    router.refresh();
  };

  return (
    <label
      className={`inline-flex min-w-0 items-center gap-1 rounded-lg border border-line bg-white text-navy ${
        compact ? "h-9 shrink px-1 sm:gap-1.5 sm:h-10 sm:px-2.5" : "h-11 px-3"
      }`}
    >
      <Globe
        size={compact ? 14 : 16}
        className={`shrink-0 text-brand ${compact ? "hidden sm:block" : ""}`}
        aria-hidden="true"
      />
      <span className="sr-only">{t("common.switchLanguage")}</span>
      <select
        value={locale}
        onChange={(event) => onChange(event.target.value)}
        aria-label={t("common.language")}
        className={`min-w-0 cursor-pointer truncate bg-transparent font-display font-700 uppercase tracking-[0.03em] text-navy outline-none ${
          compact
            ? "max-w-[4.55rem] text-[0.68rem] sm:max-w-[7.5rem] sm:text-xs lg:max-w-[6rem] xl:max-w-[8rem]"
            : "max-w-[8.5rem] text-sm"
        }`}
      >
        {languages.map((language) => (
          <option key={language.code} value={language.code} lang={language.locale}>
            {language.native_name}
          </option>
        ))}
      </select>
    </label>
  );
}
