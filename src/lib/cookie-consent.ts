export const COOKIE_CONSENT_NAME = "pdt_cookie_consent";
export const COOKIE_CONSENT_VERSION = "2026-12";

export type CookieConsent = {
  necessary: true;
  analytics: boolean;
  version: string;
  timestamp: string;
};

export function hasGlobalPrivacyControl(): boolean {
  if (typeof navigator === "undefined") return false;
  return Boolean(
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl,
  );
}

export function readCookieConsent(): CookieConsent | null {
  if (typeof document === "undefined") return null;
  const prefix = `${COOKIE_CONSENT_NAME}=`;
  const entry = document.cookie
    .split("; ")
    .find((item) => item.startsWith(prefix));
  if (!entry) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(entry.slice(prefix.length))) as Partial<CookieConsent>;
    if (parsed.version !== COOKIE_CONSENT_VERSION || typeof parsed.analytics !== "boolean") {
      return null;
    }
    return {
      necessary: true,
      analytics: parsed.analytics,
      version: COOKIE_CONSENT_VERSION,
      timestamp: typeof parsed.timestamp === "string" ? parsed.timestamp : "",
    };
  } catch {
    return null;
  }
}

export function writeCookieConsent(analytics: boolean): CookieConsent {
  const consent: CookieConsent = {
    necessary: true,
    analytics: analytics && !hasGlobalPrivacyControl(),
    version: COOKIE_CONSENT_VERSION,
    timestamp: new Date().toISOString(),
  };
  if (typeof document !== "undefined") {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${COOKIE_CONSENT_NAME}=${encodeURIComponent(JSON.stringify(consent))}; path=/; max-age=15552000; SameSite=Lax${secure}`;
    window.dispatchEvent(new CustomEvent("pdt:consent-change"));
  }
  return consent;
}

export function analyticsAllowed(consent: CookieConsent | null): boolean {
  return Boolean(consent?.analytics) && !hasGlobalPrivacyControl();
}
