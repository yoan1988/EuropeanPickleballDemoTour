"use client";

import { CheckCircle2 } from "lucide-react";
import BentoEventCard from "@/components/BentoEventCard";
import { requestEventParticipation } from "@/actions/brand-portal";
import type { BrandEventRequest, EventWithBrands } from "@/lib/types";

const STATUS_LABELS = {
  requested: "Requested - invoice pending",
  invoiced: "Invoiced",
  paid: "Paid",
} as const;

export default function BrandScheduleEvents({
  events,
  requests,
}: {
  events: EventWithBrands[];
  requests: BrandEventRequest[];
}) {
  const requestByEvent = new Map(
    requests.map((request) => [request.event_id, request]),
  );

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => {
        const request = requestByEvent.get(event.id);
        const action = request ? (
          <div className="rounded-xl border border-line bg-ice p-4">
            <label className="flex cursor-not-allowed items-center gap-2.5 text-sm font-600 text-navy">
              <input
                type="checkbox"
                checked
                readOnly
                disabled
                className="h-5 w-5 accent-[#285fbf]"
              />
              Participation selected - locked
            </label>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-700 uppercase tracking-[0.08em] text-brand">
              <CheckCircle2 size={14} />
              {STATUS_LABELS[request.status]}
            </p>
          </div>
        ) : (
          <form action={requestEventParticipation}>
            <input type="hidden" name="event_id" value={event.id} />
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-lg border border-line px-4 py-3 text-left text-sm font-600 text-navy transition-colors hover:border-brand hover:bg-ice"
              title="Once selected, this choice cannot be undone."
            >
              <span className="pointer-events-none flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 border-navy" />
              <span>
                Select this event
                <span className="mt-0.5 block text-xs font-400 text-muted">
                  Locked once clicked - invoice requested separately
                </span>
              </span>
            </button>
          </form>
        );

        const badge = request ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-700 uppercase tracking-[0.08em] text-brand">
            <CheckCircle2 size={13} />
            {STATUS_LABELS[request.status]}
          </span>
        ) : null;

        return (
          <BentoEventCard
            key={event.id}
            event={event}
            action={action}
            badge={badge}
          />
        );
      })}
    </div>
  );
}
