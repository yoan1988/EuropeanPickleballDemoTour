import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRegions } from "@/lib/regions";
import {
  makeTranslator,
  type LanguageRow,
  type Messages,
  type Translator,
} from "@/lib/i18n-shared";

const FALLBACK_LOCALE = "en";

async function loadLanguages(): Promise<LanguageRow[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("languages")
    .select("code, name, native_name, locale, aliases, countries, is_default, is_active, sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("Failed to load languages:", error.message);
    return [];
  }
  return (data ?? []) as LanguageRow[];
}

export const getLanguages = unstable_cache(loadLanguages, ["languages"], {
  tags: ["public", "languages"],
  revalidate: 3600,
});

export async function getDefaultLocale(): Promise<string> {
  const languages = await getLanguages();
  return (
    languages.find((language) => language.is_default)?.code ??
    languages[0]?.code ??
    FALLBACK_LOCALE
  );
}

export async function resolveLocale(value: string | null | undefined): Promise<string> {
  const languages = await getLanguages();
  if (value && languages.some((language) => language.code === value)) return value;
  return (
    languages.find((language) => language.is_default)?.code ??
    languages[0]?.code ??
    FALLBACK_LOCALE
  );
}

async function loadUiMessages(locale: string): Promise<Messages> {
  const admin = createAdminClient();
  const locales = Array.from(new Set([FALLBACK_LOCALE, locale]));
  const rows: { key: string; locale: string; value: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin
      .from("ui_translations")
      .select("key, locale, value")
      .in("locale", locales)
      .order("key", { ascending: true })
      .order("locale", { ascending: true })
      .range(from, from + 999);
    if (error) {
      console.error("Failed to load UI translations:", error.message);
      return {};
    }
    const chunk = (data ?? []) as { key: string; locale: string; value: string }[];
    rows.push(...chunk);
    if (chunk.length < 1000) break;
  }
  const messages: Messages = {};
  for (const row of rows) {
    if (row.locale === FALLBACK_LOCALE) messages[row.key] = row.value;
  }
  for (const row of rows) {
    if (row.locale === locale) messages[row.key] = row.value;
  }
  return messages;
}

export const getUiMessages = unstable_cache(loadUiMessages, ["ui-messages"], {
  tags: ["public", "translations"],
  revalidate: 3600,
});

export async function getTranslator(locale: string): Promise<Translator> {
  const messages = await getUiMessages(await resolveLocale(locale));
  return makeTranslator(messages);
}

export async function getI18n(locale: string) {
  const [languages, regions] = await Promise.all([getLanguages(), getRegions()]);
  const validLocale = languages.some((language) => language.code === locale)
    ? locale
    : languages.find((language) => language.is_default)?.code ?? FALLBACK_LOCALE;
  const messages = await getUiMessages(validLocale);
  return {
    locale: validLocale,
    languages,
    regions,
    messages,
    t: makeTranslator(messages),
  };
}

async function loadContentTranslations(locale: string) {
  const admin = createAdminClient();
  const rows: { entity_type: string; entity_id: string; field: string; value: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin
      .from("content_translations")
      .select("entity_type, entity_id, field, value")
      .eq("locale", locale)
      .order("entity_type", { ascending: true })
      .order("entity_id", { ascending: true })
      .order("field", { ascending: true })
      .range(from, from + 999);
    if (error) {
      console.error("Failed to load content translations:", error.message);
      return {};
    }
    const chunk = (data ?? []) as { entity_type: string; entity_id: string; field: string; value: string }[];
    rows.push(...chunk);
    if (chunk.length < 1000) break;
  }
  const result: Record<string, string> = {};
  for (const row of rows) {
    result[`${row.entity_type}:${row.entity_id}:${row.field}`] = row.value;
  }
  return result;
}

const getCachedContentTranslations = unstable_cache(loadContentTranslations, ["content-translations"], {
  tags: ["public", "translations", "content"],
  revalidate: 3600,
});

export async function getContentTranslations(locale: string): Promise<Map<string, string>> {
  const cached = await getCachedContentTranslations(locale);
  return new Map(Object.entries(cached ?? {}));
}

export function contentKey(entityType: string, entityId: string, field: string): string {
  return `${entityType}:${entityId}:${field}`;
}

export function localizeRecords<T extends { id: string }>(
  lookup: Map<string, string>,
  entityType: string,
  records: T[],
  fields: string[],
): T[] {
  if (lookup.size === 0) return records;
  return records.map((record) => {
    const copy: Record<string, unknown> = { ...record };
    for (const field of fields) {
      const translated = lookup.get(contentKey(entityType, record.id, field));
      if (translated !== undefined) copy[field] = translated;
    }
    return copy as T;
  });
}
