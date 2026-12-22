export const DEFAULT_SETTINGS = {
  whatsappNumber: "",
  contactEmail: "",
  notificationEmail: "",
  instagramPersonalUrl: "https://www.instagram.com/yohan-dubas/",
  instagramTourUrl: "https://www.instagram.com/european_pickleball_demo_tour/",
  heroTitle: "THE BEST WAY TO FIND YOUR NEXT PADDLE.",
  heroSubtitle:
    "Discover and test the latest pickleball paddles from leading international brands. We bring the paddles to major tournaments and clubs across Europe. You just show up and play.",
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
