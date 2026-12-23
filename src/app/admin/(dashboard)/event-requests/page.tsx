import type { Metadata } from "next";
import { CalendarCheck, CheckCircle2 } from "lucide-react";
import { updateEventRequestStatus } from "@/actions/admin-event-requests";
import { getAdminEventRequests } from "@/lib/brand-portal";
import { formatDateTime, formatEventDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Event requests",
  robots: { index: false, follow: false },
};

const STATUS_STYLES = {
  requested: "bg-amber-100 text-amber-800",
  invoiced: "bg-blue-100 text-blue-800",
  paid: "bg-emerald-100 text-emerald-700",
} as const;

export default async function AdminEventRequestsPage() {
  const requests = await getAdminEventRequests();

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">
          Tour operations
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          Event requests
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          Brands lock their participation from their Schedule tab. Send the
          fixed participation-fee invoice, then track it as invoiced and paid.
        </p>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
            <CalendarCheck size={24} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
            No event requests yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Brands selecting events in their schedule tab will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => {
            const brand = Array.isArray(request.brands)
              ? request.brands[0]
              : request.brands;
            const event = Array.isArray(request.events)
              ? request.events[0]
              : request.events;
            return (
              <article
                key={request.id}
                className="rounded-2xl border border-line bg-white p-5 shadow-soft"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-2xl font-800 uppercase text-navy">
                        {brand?.name ?? "Brand"}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${STATUS_STYLES[request.status]}`}
                      >
                        {request.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-600 text-navy">
                      {event?.title ?? "Event"}
                    </p>
                    {event && (
                      <p className="mt-0.5 text-sm text-muted">
                        {formatEventDate(event.start_date)} - {event.city},{" "}
                        {event.country}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted">
                      Requested {formatDateTime(request.created_at)}
                    </p>
                    {brand?.contact_email && (
                      <p className="mt-1 text-sm">
                        <a
                          href={`mailto:${brand.contact_email}`}
                          className="font-600 text-brand underline underline-offset-2"
                        >
                          {brand.contact_email}
                        </a>
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {request.status === "requested" && (
                      <form action={updateEventRequestStatus}>
                        <input type="hidden" name="id" value={request.id} />
                        <input type="hidden" name="status" value="invoiced" />
                        <button type="submit" className="btn btn-primary btn-sm">
                          <CheckCircle2 size={16} />
                          Mark invoice sent
                        </button>
                      </form>
                    )}
                    {request.status === "invoiced" && (
                      <form action={updateEventRequestStatus}>
                        <input type="hidden" name="id" value={request.id} />
                        <input type="hidden" name="status" value="paid" />
                        <button type="submit" className="btn btn-primary btn-sm">
                          <CheckCircle2 size={16} />
                          Mark as paid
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
