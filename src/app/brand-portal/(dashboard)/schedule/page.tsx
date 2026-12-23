import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, CheckCircle2, ExternalLink } from "lucide-react";
import { requestEventParticipation } from "@/actions/brand-portal";
import { requireBrand } from "@/lib/brand-auth";
import { getBrandSchedule } from "@/lib/brand-portal";
import { formatCategory, formatEventDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Schedule",
  robots: { index: false, follow: false },
};

const REQUEST_STATUS_LABELS = {
  requested: "Requested - invoice pending",
  invoiced: "Invoiced",
  paid: "Paid",
} as const;

export default async function BrandPortalSchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ requested?: string; error?: string }>;
}) {
  const params = await searchParams;
  const { brand } = await requireBrand();
  const { events, requests } = await getBrandSchedule(brand.id);
  const requestByEvent = new Map(
    requests.map((request) => [request.event_id, request]),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">
            Event calendar
          </p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
            Schedule
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Select the events you would like to participate in. Once selected,
            your choice is locked and the tour team will send you an invoice for
            the fixed participation fee. The platform never sells paddles,
            processes orders or takes commissions on sales.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/brand-portal/offers" className="btn btn-secondary btn-sm">
            Offers
          </Link>
          <Link
            href="/#schedule"
            target="_blank"
            className="btn btn-secondary btn-sm"
          >
            Public calendar
            <ExternalLink size={15} />
          </Link>
        </div>
      </div>

      {params.requested && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Participation request registered and locked. The tour team will send
          your invoice.
        </div>
      )}
      {params.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          This event is no longer available for participation requests.
        </div>
      )}

      {events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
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
        <div className="space-y-4">
          {events.map((event) => {
            const request = requestByEvent.get(event.id);
            const status = request?.status;
            return (
              <article
                key={event.id}
                className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-brand/10 px-2.5 py-1 font-display text-xs font-700 uppercase tracking-[0.06em] text-brand">
                        {formatCategory(event.category)}
                      </span>
                      <span className="font-display text-sm font-700 uppercase tracking-[0.08em] text-navy">
                        {formatEventDate(event.start_date, event.end_date)}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl font-800 uppercase text-navy">
                      {event.title}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {event.city}, {event.country}
                      {event.venue ? ` - ${event.venue}` : ""}
                    </p>
                    {event.description && (
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
                        {event.description}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0">
                    {request ? (
                      <div>
                        <label className="flex cursor-not-allowed items-center gap-2.5 text-sm font-600 text-navy">
                          <input
                            type="checkbox"
                            checked
                            readOnly
                            disabled
                            className="h-5 w-5 accent-[#285fbf]"
                          />
                          Participation selected
                        </label>
                        <p className="mt-1.5 text-xs font-600 uppercase tracking-[0.08em] text-brand">
                          {REQUEST_STATUS_LABELS[status ?? "requested"]}
                        </p>
                      </div>
                    ) : (
                      <form action={requestEventParticipation}>
                        <input type="hidden" name="event_id" value={event.id} />
                        <button
                          type="submit"
                          className="flex items-center gap-2.5 rounded-lg border border-line px-4 py-3 text-left text-sm font-600 text-navy transition-colors hover:border-brand hover:bg-ice"
                          title="Once selected, this choice cannot be undone."
                        >
                          <input
                            type="checkbox"
                            aria-hidden="true"
                            tabIndex={-1}
                            className="pointer-events-none h-5 w-5 accent-[#285fbf]"
                          />
                          <span>
                            Select this event
                            <span className="mt-0.5 block text-xs font-400 text-muted">
                              Locked once clicked - invoice sent by the tour
                              team
                            </span>
                          </span>
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
