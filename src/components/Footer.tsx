import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";
import Logo from "./Logo";
import { InstagramIcon } from "./InstagramIcon";
import type { SiteSettings } from "@/lib/types";
import { buildWhatsAppUrl, instagramHandle, isConfigured } from "@/lib/settings";

const navLinks = [
  { label: "Home", href: "/#home" },
  { label: "The Concept", href: "/#concept" },
  { label: "For Players", href: "/#for-players" },
  { label: "For Brands", href: "/#for-brands" },
  { label: "For Clubs", href: "/#for-clubs" },
  { label: "Schedule", href: "/#schedule" },
  { label: "Contact", href: "/#contact" },
  { label: "Brands directory", href: "/brands" },
  { label: "Brand login", href: "/brand-portal/login" },
];

export default function Footer({ settings }: { settings: SiteSettings }) {
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    "Hello European Pickleball Demo Tour!",
  );
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-white text-navy">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-8 lg:py-14">
        <div className="lg:col-span-5">
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            {settings.footerDescription}
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {isConfigured(settings.instagramPersonalUrl) && (
              <a
                href={settings.instagramPersonalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-navy transition-colors hover:border-brand hover:text-brand"
                aria-label={`Personal Instagram profile-${instagramHandle(settings.instagramPersonalUrl)}`}
              >
                <InstagramIcon size={18} />
              </a>
            )}
            {isConfigured(settings.instagramTourUrl) && (
              <a
                href={settings.instagramTourUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-navy transition-colors hover:border-brand hover:text-brand"
                aria-label={`Tour Instagram profile-${instagramHandle(settings.instagramTourUrl)}`}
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
                aria-label="Contact us on WhatsApp"
              >
                <MessageCircle size={18} />
              </a>
            )}
            {isConfigured(settings.contactEmail) && (
              <a
                href={`mailto:${settings.contactEmail}`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-navy transition-colors hover:border-brand hover:text-brand"
                aria-label={`Email ${settings.contactEmail}`}
              >
                <Mail size={18} />
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-3">
          <h2 className="font-display text-xs font-700 uppercase tracking-[0.16em] text-muted">
            Navigation
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 lg:grid-cols-1">
            {navLinks.map((link) => (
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
            Get in touch
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-navy/75">
            <li>
              {isConfigured(settings.contactEmail) ? (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="inline-flex items-center gap-2 transition-colors hover:text-brand"
                >
                  <Mail size={15} />
                  {settings.contactEmail}
                </a>
              ) : (
                <span className="inline-flex items-center gap-2 text-muted">
                  <Mail size={15} />
                  Email placeholder - to configure
                </span>
              )}
            </li>
            <li>
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 transition-colors hover:text-brand"
                >
                  <MessageCircle size={15} />
                  Chat on WhatsApp
                </a>
              ) : (
                <span className="inline-flex items-center gap-2 text-muted">
                  <MessageCircle size={15} />
                  WhatsApp placeholder - to configure
                </span>
              )}
            </li>
            <li>
              <a
                href={settings.instagramTourUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition-colors hover:text-brand"
              >
                <InstagramIcon size={15} />
                {instagramHandle(settings.instagramTourUrl)}
              </a>
            </li>
            <li>
              <a
                href={settings.instagramPersonalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition-colors hover:text-brand"
              >
                <InstagramIcon size={15} />
                {instagramHandle(settings.instagramPersonalUrl)}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-3 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            {settings.footerCopyright ||
              `© ${year} European Pickleball Demo Tour. All rights reserved.`}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/privacy" className="transition-colors hover:text-brand">
              Privacy Policy
            </Link>
            <Link href="/cookies" className="transition-colors hover:text-brand">
              Cookie Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
