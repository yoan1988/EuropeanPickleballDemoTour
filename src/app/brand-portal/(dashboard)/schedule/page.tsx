import type { Metadata } from "next";
import { CalendarDays, CheckCircle2 } from "lucide-react";
import BrandScheduleEvents from "@/components/brand/BrandScheduleEvents";
import { requireBrand } from "@/lib/brand-auth";
import { getBrandSchedule } from "@/lib/brand-portal";
import { getI18n } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Schedule",
  robots: { index: false, follow: false },
};

export default async function BrandPortalSchedulePage({
  searchParams,
}: {
  searchParams: Promise<{
    requested?: string;
    error?: string;
  }>;
}) {
  const params = await searchParams;
  const { brand } = await requireBrand();
  const { t } = await getI18n("en");
  const { events, requests } = await getBrandSchedule(brand.id);
  const eventRegions = Array.from(new Set(events.map((event) => event.region).filter(Boolean)));
  const regionNames = eventRegions.map((code) => t(`region.${code}`)).join(", ");

  const eventErrorMessages: Record<string, string> = {
    unavailable: "This event is no longer available for participation requests.",
    request: "Could not select this event. Please try again.",
    shipping: "Shipping destination is not configured for this event yet. Contact the tour team.",
    paddles: "No demo paddles are available at this event's shipping location yet. Send paddles there or check that existing stock is not already allocated to another event.",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">
            Event calendar
          </p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
            Schedule
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Open an event to select your participation (locked once clicked).
            Invoices and payment follow-up are available in Billing.
          </p>
        </div>
      </div>

      {eventRegions.length > 0 && (
        <div className="rounded-xl border border-brand/25 bg-brand/5 px-4 py-3 text-sm leading-relaxed text-navy">
          <strong className="font-700">{t("brandPortal.scheduleRegionsTitle")}</strong>{" "}
          {t("brandPortal.scheduleRegionsNote", { regions: regionNames })}
        </div>
      )}

      {params.requested && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Participation request registered and locked.
        </div>
      )}
      {params.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          {eventErrorMessages[params.error] ?? "This event request could not be completed."}
        </div>
      )}

      {events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand-ink">
            <CalendarDays size={24} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
            New dates coming soon
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Upcoming tour stops will appear here as soon as they are confirmed.
          </p>
        </div>
      ) : (
        <BrandScheduleEvents
          events={events}
          requests={requests}
          savedFilters={{
            category: brand.schedule_category ?? "all",
            region: brand.schedule_region ?? "all",
            country: brand.schedule_country ?? "all",
          }}
        />
      )}
    </div>
  );
}
