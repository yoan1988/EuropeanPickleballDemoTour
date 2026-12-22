export const DEFAULT_SETTINGS = {
  whatsappNumber: "+33782619498",
  contactEmail: "yoansimons@gmail.com",
  notificationEmail: "yoansimons@gmail.com",
  instagramPersonalUrl: "https://www.instagram.com/yoan_pickleball/",
  instagramTourUrl: "https://www.instagram.com/european_pickleball_demo_tour/",
  heroTitle: "THE ONLY WAY TO TEST THE BEST PADDLES IN EUROPE",
  heroSubtitle:
    "Test the latest paddles from leading international brands at tournaments and clubs across Europe.",
  footerDescription:
    "Bringing the world's leading pickleball paddles to players across Europe.",
  footerCopyright: "© 2027 European Pickleball Demo Tour. All rights reserved.",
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
    return segment ? `@${segment}` : "@instagram";
  } catch {
    return "@instagram";
  }
}
