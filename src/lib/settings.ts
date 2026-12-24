export const DEFAULT_SETTINGS = {
  whatsappNumber: "",
  contactEmail: "",
  notificationEmail: "",
  instagramPersonalUrl: "",
  instagramTourUrl: "",
  tiktokUrl: "",
  heroTitle: "",
  heroSubtitle: "",
  footerDescription: "",
  footerCopyright: "",
} as const;

export type SettingKey = keyof typeof DEFAULT_SETTINGS;

export function isConfigured(value: string | null | undefined): boolean {
  return Boolean(value && value.trim().length > 0);
}

export function whatsappDigits(value: string | null | undefined): string {
  return (value ?? "").replace(/[^\d]/g, "");
}

export function buildWhatsAppUrl(
  number: string | null | undefined,
  message?: string,
): string | null {
  const digits = whatsappDigits(number);
  if (!digits) return null;
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${query}`;
}

export function instagramHandle(url: string): string {
  try {
    const segment = new URL(url).pathname
      .replace(/\/+$/, "")
      .split("/")
      .filter(Boolean)
      .pop();
    const cleaned = segment ? segment.replace(/^@+/, "") : "";
    return cleaned ? `@${cleaned}` : "@instagram";
  } catch {
    return "@instagram";
  }
}
