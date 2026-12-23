export interface LanguageRow {
  code: string;
  name: string;
  native_name: string;
  locale: string;
  aliases: string[];
  countries: string[];
  is_default: boolean;
  is_active: boolean;
  sort_order: number;
}

export type Messages = Record<string, string>;
export type Translator = (key: string, params?: Record<string, string | number>) => string;

export function translate(
  messages: Messages,
  key: string,
  params?: Record<string, string | number>,
): string {
  let value = messages[key];
  if (value === undefined) return key;
  if (params) {
    for (const [name, replacement] of Object.entries(params)) {
      value = value.replaceAll(`{${name}}`, String(replacement));
    }
  }
  return value;
}

export function makeTranslator(messages: Messages): Translator {
  return (key, params) => translate(messages, key, params);
}

export function localePath(locale: string, path = "/"): string {
  if (!path.startsWith("/")) return path;
  if (path === "/") return `/${locale}`;
  return `/${locale}${path}`;
}

export function replaceLocaleInPath(pathname: string, locale: string): string {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return `/${locale}`;
  return `/${locale}/${parts.slice(1).join("/")}`;
}
