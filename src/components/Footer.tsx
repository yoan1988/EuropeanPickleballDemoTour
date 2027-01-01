import Link from "next/link";
import { Mail } from "lucide-react";
import Logo from "./Logo";
import CookieSettingsButton from "./CookieSettingsButton";
import { InstagramIcon } from "./InstagramIcon";
import { TikTokIcon } from "./TikTokIcon";
import { WhatsAppIcon } from "./WhatsAppIcon";
import type { SiteSettings } from "@/lib/types";
import { buildWhatsAppUrl, instagramHandle, isConfigured } from "@/lib/settings";
import { getI18n } from "@/lib/i18n";
import { localePath } from "@/lib/i18n-shared";

export default async function Footer({
  settings,
  locale,
}: {
  settings: SiteSettings;
  locale: string;
}) {
  const { t } = await getI18n(locale);
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    t("common.whatsAppGreeting"),
  );
  const home = localePath(locale);
  const playerLinks = [
    { label: t("nav.home"), href: `${home}/#home` },
    { label: t("nav.schedule"), href: `${home}/#schedule` },
    { label: t("nav.contact"), href: `${home}/#contact` },
  ];
  const businessLinks = [
    { label: t("nav.brands"), href: localePath(locale, "/brands") },
    { label: t("nav.clubs"), href: localePath(locale, "/clubs") },
    { label: t("nav.schedule"), href: `${home}/#schedule` },
    { label: t("footer.career"), href: `${home}/career` },
    { label: t("nav.contact"), href: `${home}/#contact` },
  ];

  return (
    <footer className="border-t border-line bg-white text-navy">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-8 lg:py-14">
        <div className="lg:col-span-5">
          <Logo alt={t("common.logoAlt")} />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            {settings.footerDescription}
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {isConfigured(settings.instagramTourUrl) && (
              <a
                href={settings.instagramTourUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white shadow-soft transition-transform hover:scale-105"
                style={{
                  background:
                    "radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)",
                }}
                aria-label={`${t("common.tourInstagram")} ${instagramHandle(settings.instagramTourUrl)}`}
              >
                <InstagramIcon size={19} />
              </a>
            )}
            {isConfigured(settings.tiktokUrl) && (
              <a
                href={settings.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black text-white shadow-soft transition-transform hover:scale-105"
                aria-label={`${t("common.tiktok")} ${instagramHandle(settings.tiktokUrl)}`}
              >
                <TikTokIcon size={19} />
              </a>
            )}
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white shadow-soft transition-transform hover:scale-105"
                aria-label={t("common.chatWhatsApp")}
              >
                <WhatsAppIcon size={19} />
              </a>
            )}
            {isConfigured(settings.contactEmail) && (
              <a
                href={`mailto:${settings.contactEmail}`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-ink text-white shadow-soft transition-transform hover:scale-105"
                aria-label={`${t("common.email")} ${settings.contactEmail}`}
              >
                <Mail size={19} />
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-3">
          <h2 className="font-display text-xs font-700 uppercase tracking-[0.16em] text-muted">
            {t("footer.forPlayers")}
          </h2>
          <ul className="mt-4 space-y-2">
            {playerLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-navy/75 transition-colors hover:text-brand-ink"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-4">
          <h2 className="font-display text-xs font-700 uppercase tracking-[0.16em] text-muted">
            {t("footer.forBusiness")}
          </h2>
          <ul className="mt-4 space-y-2">
            {businessLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-navy/75 transition-colors hover:text-brand-ink"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="!mt-4 border-t border-line pt-4">
              <Link
                href="/brand-portal/login"
                rel="nofollow"
                className="text-sm font-600 text-navy transition-colors hover:text-brand-ink"
              >
                {t("footer.brandLogin")}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-3 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>{settings.footerCopyright}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              href={localePath(locale, "/privacy")}
              className="transition-colors hover:text-brand-ink"
            >
              {t("footer.privacy")}
            </Link>
            <Link
              href={localePath(locale, "/cookies")}
              className="transition-colors hover:text-brand-ink"
            >
              {t("footer.cookies")}
            </Link>
            <Link
              href={localePath(locale, "/terms")}
              className="transition-colors hover:text-brand-ink"
            >
              {t("footer.terms")}
            </Link>
            <Link
              href={localePath(locale, "/accessibility")}
              className="transition-colors hover:text-brand-ink"
            >
              {t("footer.accessibility")}
            </Link>
            <CookieSettingsButton label={t("cookies.banner.settings")} />
            <Link
              href={localePath(locale, "/privacy")}
              className="transition-colors hover:text-brand-ink"
            >
              {t("footer.doNotSell")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
