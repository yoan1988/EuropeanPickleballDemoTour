"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { formatEventDate } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";
import {
  EVENT_STATUS_BADGE_STYLES,
  EVENT_STATUS_LABELS,
  type EventDisplayStatus,
} from "@/lib/event-schedule";
import type { BrandEventRequest, EventWithBrands } from "@/lib/types";

const PARTICIPATION_LABELS: Record<BrandEventRequest["status"], string> = {
  requested: "Requested — invoice pending",
  invoiced: "Invoiced — payment pending",
  paid: "Confirmed & paid",
  cancelled: "Participation cancelled",
};

const PARTICIPATION_STYLES: Record<BrandEventRequest["status"], string> = {
  requested: "bg-amber-100 text-amber-800",
  invoiced: "bg-brand text-white",
  paid: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-ice text-muted",
};

export default function BrandScheduleCard({
  event,
  request,
  href,
  displayStatus,
}: {
  event: EventWithBrands;
  request: BrandEventRequest | null;
  href: string;
  displayStatus: EventDisplayStatus;
}) {
  const { locale, languages, t } = useI18n();
  const intlLocale = languages.find((language) => language.code === locale)?.locale ?? locale;
  const imageSrc = event.image_url || "/images/pickleball-event-placeholder.svg";
  const categoryLabel = t(`category.${event.category.toLowerCase()}`);

  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white text-left transition-colors hover:border-brand/50 hover:shadow-soft"
    >
      <span className="relative block aspect-[16/9] w-full overflow-hidden bg-white">
        <Image
          src={imageSrc}
          alt={event.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <span className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span
            className={`rounded-full px-2.5 py-1 font-display text-[0.68rem] font-700 uppercase tracking-[0.08em] ${
              event.category === "TOURNAMENT" ? "bg-navy text-white" : "bg-ball text-navy"
            }`}
          >
            {categoryLabel}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 font-display text-[0.68rem] font-700 uppercase tracking-[0.08em] ${EVENT_STATUS_BADGE_STYLES[displayStatus]}`}
          >
            {EVENT_STATUS_LABELS[displayStatus]}
          </span>
        </span>
      </span>
      <span className="flex flex-1 flex-col p-5">
        <span className="font-display text-2xl font-800 uppercase leading-tight text-navy">
          {event.title}
        </span>
        <span className="mt-2 flex items-center gap-1.5 text-sm text-muted">
          <CalendarDays size={14} className="shrink-0 text-brand-ink" />
          {formatEventDate(event.start_date, event.end_date, intlLocale)}
        </span>
        <span className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <MapPin size={14} className="shrink-0 text-brand-ink" />
          {event.city}, {event.country}
          {event.region ? ` · ${t(`region.${event.region}`)}` : ""}
        </span>
        {event.venue && <span className="mt-1 text-sm font-600 text-navy">{event.venue}</span>}
        {event.description && (
          <span className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
            {event.description}
          </span>
        )}
        <span className="mt-3 flex flex-wrap items-center gap-2">
          {typeof event.price_cents === "number" && event.price_cents > 0 && (
            <span className="rounded-full bg-ice px-2.5 py-1 text-xs font-600 text-navy">
              {t("event.participation")} {formatEuros(event.price_cents, event.currency ?? "EUR")}
            </span>
          )}
          {request && (
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-700 uppercase tracking-[0.04em] ${PARTICIPATION_STYLES[request.status]}`}
            >
              {PARTICIPATION_LABELS[request.status]}
            </span>
          )}
          {event.shipping_location ? (
            event.stock_received ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-700 text-emerald-700">
                Paddles received in {event.country}
              </span>
            ) : (
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-700 text-amber-800">
                Send paddles to {event.country} first
              </span>
            )
          ) : (
            <span className="rounded-full bg-ice px-2.5 py-1 text-xs font-700 text-muted">
              {event.country} hub not configured
            </span>
          )}
        </span>
        <span className="mt-4 inline-flex items-center gap-1.5 font-display text-sm font-700 uppercase tracking-[0.08em] text-brand-ink">
          View details
          <ArrowUpRight size={15} />
        </span>
      </span>
    </Link>
  );
}
