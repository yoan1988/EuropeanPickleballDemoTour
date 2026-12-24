"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { RegionRow } from "@/lib/regions";
import {
  makeTranslator,
  type LanguageRow,
  type Messages,
  type Translator,
} from "@/lib/i18n-shared";

interface I18nContextValue {
  locale: string;
  languages: LanguageRow[];
  regions: RegionRow[];
  messages: Messages;
  t: Translator;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  locale,
  languages,
  regions,
  messages,
  children,
}: {
  locale: string;
  languages: LanguageRow[];
  regions: RegionRow[];
  messages: Messages;
  children: ReactNode;
}) {
  const value = useMemo<I18nContextValue>(
    () => ({ locale, languages, regions, messages, t: makeTranslator(messages) }),
    [locale, languages, regions, messages],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}
