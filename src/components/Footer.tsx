import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";
import { InstagramIcon } from "./InstagramIcon";
import Logo from "./Logo";
import type { SiteSettings } from "@/lib/types";
import { buildWhatsAppUrl, instagramHandle, isConfigured } from "@/lib/settings";

const navLinks = [
  { label: "Home", href: "/#home" },
  { label: "The Concept", href: "/#concept" },
  { label: "For Players", href: "/#for-players" },
  { label: "For Brands", href: "/#for-brands" },
  { label: "Schedule", href: "/#schedule" },
  { label: "Contact", href: "/#contact" },
];

export default function Footer({ settings }: { settings: SiteSettings }) {
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    "Hello European Pickleball Demo Tour!",
  );
  const year = new Date().getFullYear();

  return (
    <footer className="bg-navy text-white">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-12 lg:gap-8 lg:py-16">
        <div className="lg:col-span-5">
          <Logo variant="light" />
          <p className="mt-5 max-w-sm text-[0.98rem] leading-relaxed text-white/70">
            {settings.footerDescription}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {isConfigured(settings.instagramPersonalUrl) && (
              <a
                href={settings.instagramPersonalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-white hover:bg-white/10"
                aria-label={`Personal Instagram profile — ${instagramHandle(settings.instagramPersonalUrl)}`}
              >
                <InstagramIcon size={19} />
              </a>
            )}
            {isConfigured(settings.instagramTourUrl) && (
              <a
                href={settings.instagramTourUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-white hover:bg-white/10"
                aria-label="Tour Instagram profile — @european_pickleball_demo_tour"
              >
                <InstagramIcon size={19} />
              </a>
            )}
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-white hover:bg-white/10"
                aria-label="Contact us on WhatsApp"
              >
                <MessageCircle size={19} />
              </a>
            ) : null}
            {isConfigured(settings.contactEmail) ? (
              <a
                href={`mailto:${settings.contactEmail}`}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-white hover:bg-white/10"
                aria-label={`Email ${settings.contactEmail}`}
              >
                <Mail size={19} />
              </a>
            ) : null}
          </div>
          {!isConfigured(settings.contactEmail) && (
            <p className="mt-4 inline-flex rounded-full border border-dashed border-white/25 px-3 py-1 text-[0.7rem] font-600 uppercase tracking-[0.12em] text-white/55">
              Contact email — placeholder to configure in admin
            </p>
          )}
        </div>

        <div className="lg:col-span-3">
          <h2 className="font-display text-sm font-700 uppercase tracking-[0.18em] text-sky">
            Navigation
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 lg:grid-cols-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-white/75 transition-colors hover:text-white"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-4">
          <h2 className="font-display text-sm font-700 uppercase tracking-[0.18em] text-sky">
            Get in touch
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-white/75">
            <li>
              {isConfigured(settings.contactEmail) ? (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="inline-flex items-center gap-2 transition-colors hover:text-white"
                >
                  <Mail size={16} />
                  {settings.contactEmail}
                </a>
              ) : (
                <span className="inline-flex items-center gap-2 text-white/50">
                  <Mail size={16} />
                  Email placeholder — to configure
                </span>
              )}
            </li>
            <li>
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 transition-colors hover:text-white"
                >
                  <MessageCircle size={16} />
                  Chat on WhatsApp
                </a>
              ) : (
                <span className="inline-flex items-center gap-2 text-white/50">
                  <MessageCircle size={16} />
                  WhatsApp placeholder — to configure
                </span>
              )}
            </li>
            <li>
              <a
                href={settings.instagramTourUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition-colors hover:text-white"
              >
                <InstagramIcon size={16} />
                {instagramHandle(settings.instagramTourUrl)}
              </a>
            </li>
            <li>
              <a
                href={settings.instagramPersonalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 transition-colors hover:text-white"
              >
                <InstagramIcon size={16} />
                {instagramHandle(settings.instagramPersonalUrl)}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-4 py-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>{settings.footerCopyright || `© ${year} European Pickleball Demo Tour. All rights reserved.`}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/privacy" className="transition-colors hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/cookies" className="transition-colors hover:text-white">
              Cookie Policy
            </Link>
            <span className="text-white/35">Try before you buy.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
