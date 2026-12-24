import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";
import Logo from "./Logo";
import { InstagramIcon } from "./InstagramIcon";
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
    { label: t("nav.concept"), href: `${home}/#concept` },
    { label: t("nav.players"), href: `${home}/#for-players` },
    { label: t("nav.schedule"), href: `${home}/#schedule` },
    { label: t("nav.contact"), href: `${home}/#contact` },
  ];
  const businessLinks = [
    { label: t("nav.brands"), href: `${home}/#for-brands` },
    { label: t("nav.clubs"), href: `${home}/#for-clubs` },
    { label: t("nav.schedule"), href: `${home}/#schedule` },
    { label: t("nav.contact"), href: `${home}/#contact` },
  ];

  return (
    <footer className="border-t border-line bg-white text-navy">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-8 lg:py-14">
        <div className="lg:col-span-5">
          <Logo alt={t("site.name")} />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            {settings.footerDescription}
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {isConfigured(settings.instagramTourUrl) && (
              <a
                href={settings.instagramTourUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-navy transition-colors hover:border-brand hover:text-brand"
                aria-label={`${t("common.tourInstagram")} ${instagramHandle(settings.instagramTourUrl)}`}
              >
                <InstagramIcon size={18} />
              </a>
            )}
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-navy transition-colors hover:border-brand hover:text-brand"
                aria-label={t("common.chatWhatsApp")}
              >
                <MessageCircle size={18} />
              </a>
            )}
            {isConfigured(settings.contactEmail) && (
              <a
                href={`mailto:${settings.contactEmail}`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-navy transition-colors hover:border-brand hover:text-brand"
                aria-label={`${t("common.email")} ${settings.contactEmail}`}
              >
                <Mail size={18} />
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
                  className="text-sm text-navy/75 transition-colors hover:text-brand"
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
                  className="text-sm text-navy/75 transition-colors hover:text-brand"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="!mt-4 border-t border-line pt-4">
              <Link
                href="/brand-portal/login"
                rel="nofollow"
                className="text-sm font-600 text-navy transition-colors hover:text-brand"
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
              className="transition-colors hover:text-brand"
            >
              {t("footer.privacy")}
            </Link>
            <Link
              href={localePath(locale, "/cookies")}
              className="transition-colors hover:text-brand"
            >
              {t("footer.cookies")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
