"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import {
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Plus,
  X,
} from "lucide-react";
import type { Brand, EventCategory, EventWithBrands } from "@/lib/types";
import { formatEventDate } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";
import { useI18n } from "@/components/I18nProvider";

const categoryStyles: Record<EventCategory, string> = {
  PPA: "bg-navy text-white",
  APP: "bg-brand text-white",
  OPEN: "bg-sky text-navy",
  CLUB_DEMO: "bg-ball text-navy",
};

function BrandBadge({ brand }: { brand: Brand }) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5"
      title={brand.name}
    >
      {brand.logo_url ? (
        <Image
          src={brand.logo_url}
          alt={brand.name}
          width={128}
          height={44}
          className="h-8 w-auto max-w-[128px] object-contain"
        />
      ) : (
        <span className="font-display text-sm font-700 uppercase tracking-[0.08em] text-navy">
          {brand.name}
        </span>
      )}
    </span>
  );
}

export default function BentoEventCard({
  event,
  action,
  badge,
  showEstimatedPlayers = false,
  showParticipationFee = false,
  showConfirmedBrands = true,
}: {
  event: EventWithBrands;
  action?: ReactNode;
  badge?: ReactNode;
  showEstimatedPlayers?: boolean;
  showParticipationFee?: boolean;
  showConfirmedBrands?: boolean;
}) {
  const { locale, languages, t } = useI18n();
  const intlLocale = languages.find((language) => language.code === locale)?.locale ?? locale;
  const categoryLabel = t(`category.${event.category.toLowerCase()}`);
  const [open, setOpen] = useState(false);
  const imageSrc = event.image_url || "/images/event-placeholder.svg";

  if (!open) {
    return (
      <article className="overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-brand/40">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full flex-col text-left"
          aria-label={t("event.viewDetails", { title: event.title })}
        >
          <span className="relative block aspect-[16/10] w-full overflow-hidden bg-white">
            <Image
              src={imageSrc}
              alt={event.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover"
            />
          </span>
          <span className="flex w-full items-center justify-between gap-3 p-5">
            <span className="min-w-0">
              <span className="block font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">
                {categoryLabel}
              </span>
              <span className="mt-1 block font-display text-2xl font-800 uppercase leading-tight text-navy">
                {event.title}
              </span>
              <span className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
                <CalendarDays size={14} />
                {formatEventDate(event.start_date, event.end_date, intlLocale)}
              </span>
              {event.venue && (
                <span className="mt-1 block text-sm font-600 text-navy">{event.venue}</span>
              )}
              {event.description && (
                <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted">
                  {event.description}
                </span>
              )}
              <span className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
                <MapPin size={14} className="shrink-0 text-brand" />
                {event.city}, {event.country}
                {event.region ? ` · ${t(`region.${event.region}`)}` : ""}
              </span>
              {showParticipationFee && typeof event.price_cents === "number" && event.price_cents > 0 && (
                <span className="mt-1 block text-xs font-600 text-brand">
                  Participation: {formatEuros(event.price_cents, event.currency ?? "EUR")}
                  {event.category === "CLUB_DEMO" ? " · Club Demo" : " · Tournament Demo"}
                </span>
              )}
              {showEstimatedPlayers && event.estimated_players ? (
                <span className="mt-1 block text-xs font-600 text-navy">
                  Estimated players: {event.estimated_players.toLocaleString("en-GB")}
                </span>
              ) : null}
              {event.shipping_location ? (
                <span className="mt-1 block text-xs font-600 text-navy">
                  Ship to: {event.shipping_location.label} · {event.stock_received ? "Paddles received here" : "Send paddles here first"}
                </span>
              ) : null}
              {badge && <span className="mt-2 inline-flex">{badge}</span>}
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white">
              <Plus size={17} />
            </span>
          </span>
        </button>
      </article>
    );
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft md:col-span-2 lg:col-span-3">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.12em] ${categoryStyles[event.category]}`}>
              {categoryLabel}
            </span>
            <span className="rounded-full bg-ice px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.12em] text-navy">
              {event.status === "completed" ? t("event.completed") : t("event.upcoming")}
            </span>
            <span className="flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.1em] text-navy">
              <CalendarDays size={15} />
              {formatEventDate(event.start_date, event.end_date, intlLocale)}
            </span>
            {badge}
          </div>
          <h3 className="mt-2 font-display text-2xl font-800 uppercase leading-tight text-navy sm:text-3xl">
            {event.title}
          </h3>
          {event.venue && (
            <p className="mt-1 text-sm font-600 text-muted">{event.venue}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-600 text-navy transition-colors hover:bg-ice"
        >
          <X size={15} />
          {t("common.close")}
        </button>
      </div>

      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white">
            <Image
              src={imageSrc}
              alt={event.title}
              fill
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col lg:col-span-5">
          {event.description && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted">
              {event.description}
            </p>
          )}

          <div className={`${event.description ? "mt-4" : ""} space-y-2 text-sm text-muted`}>
            <p className="flex items-center gap-2">
              <MapPin size={15} className="shrink-0 text-brand" />
              <span className="font-600 text-navy">
                {event.city}, {event.country}
                {event.region ? ` · ${t(`region.${event.region}`)}` : ""}
              </span>
            </p>
            {showParticipationFee && typeof event.price_cents === "number" && event.price_cents > 0 && (
              <p className="font-600 text-navy">
                Participation fee: {formatEuros(event.price_cents, event.currency ?? "EUR")}
                {event.category === "CLUB_DEMO" ? " · Club Demo" : " · Tournament Demo"}
              </p>
            )}
            {showEstimatedPlayers && event.estimated_players ? (
              <p className="font-600 text-navy">
                Estimated players: {event.estimated_players.toLocaleString("en-GB")}
              </p>
            ) : null}
          </div>

          {event.shipping_location && (
            <div className="mt-4 rounded-2xl border border-line bg-white p-4 text-xs leading-relaxed">
              <p className="font-display text-[0.68rem] font-700 uppercase tracking-[0.12em] text-brand">
                Shipping destination for demo paddles
              </p>
              <p className="mt-1.5 text-sm font-700 text-navy">{event.shipping_location.label}</p>
              {event.shipping_coverage && (
                <p className="mt-1 font-600 text-navy">{event.shipping_coverage}</p>
              )}
              <div className="mt-2 space-y-0.5 text-navy">
                {event.shipping_location.recipient_name && (
                  <p>{event.shipping_location.recipient_name}</p>
                )}
                <p>
                  {[event.shipping_location.address_line1, event.shipping_location.address_line2].filter(Boolean).join(", ")}
                </p>
                <p>
                  {[event.shipping_location.postal_code, event.shipping_location.city, event.shipping_location.address_country].filter(Boolean).join(", ")}
                </p>
                {(event.shipping_location.phone || event.shipping_location.email) && (
                  <p className="text-muted">{[event.shipping_location.phone, event.shipping_location.email].filter(Boolean).join(" · ")}</p>
                )}
                {event.shipping_location.instructions && (
                  <p className="pt-1 text-muted">{event.shipping_location.instructions}</p>
                )}
              </div>
              <p className={`mt-2 font-700 ${event.stock_received ? "text-emerald-700" : "text-navy"}`}>
                {event.stock_received
                  ? "Paddles received at this location — you can select events here."
                  : "Paddles not received at this location yet."}
              </p>
              {!event.stock_received && (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="font-700 text-navy">Send demo paddles first</p>
                  <p className="mt-1 text-muted">
                    Ship your demo paddles to <strong>{event.shipping_location.label}</strong> using the shipping address above. Event selection unlocks automatically when admin records their receipt. You will then be able to fill in each paddle&apos;s information such as description, image and technical description.
                  </p>
                </div>
              )}
              {action && <div className="mt-3 border-t border-line pt-3">{action}</div>}
              <p className="mt-3 border-t border-line pt-3 text-muted">
                Note: You can send additional paddles to the address above at any time, with no limit on quantity. Paddles received before the event date will be included in this event. Any paddles received afterwards will be kept for future events in the same country or region. Please send only the paddles you want players to test. Do not include any other products or promotional materials.
              </p>
            </div>
          )}

          {action && !event.shipping_location && <div className="mt-4">{action}</div>}

          {showConfirmedBrands && event.brands.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-[0.68rem] font-700 uppercase tracking-[0.14em] text-muted">
                {t("event.confirmedBrands")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {event.brands.map((brand) => (
                  <BrandBadge key={brand.id} brand={brand} />
                ))}
              </div>
            </div>
          )}

          {event.demoProducts.length > 0 && (
            <p className="mt-4 text-xs leading-relaxed text-muted">
              <span className="font-700 uppercase tracking-[0.1em] text-navy">
                {t("event.demoPaddles")}
              </span>{" "}
              {event.demoProducts.map((product) => product.name).join(", ")}
            </p>
          )}

          {event.external_url && (
            <div className="mt-5">
              <a
                href={event.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                {t("event.info")}
                <ArrowUpRight size={15} />
              </a>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
