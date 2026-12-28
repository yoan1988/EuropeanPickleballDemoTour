import Link from "next/link";
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { formatCategory, formatDateTime, formatEventDate } from "@/lib/format";
import { formatEuros, PRICING_TRACK_LABELS } from "@/lib/pricing";
import type { EventRow } from "@/lib/types";
import {
  EVENT_STATUS_LABELS,
  getEventDisplayStatus,
} from "@/lib/event-schedule";

export function DetailItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">{label}</p>
      <p className="mt-1 text-sm text-navy">{value}</p>
    </div>
  );
}

export default function EventDetails({
  event,
  todayIso,
}: {
  event: EventRow;
  todayIso: string;
}) {
  const displayStatus = getEventDisplayStatus(event, todayIso);
  return (
    <div className="space-y-4">
      {event.image_url && (
        <div className="relative h-44 w-full overflow-hidden rounded-xl bg-mist sm:max-w-md">
          <Image src={event.image_url} alt={event.title} fill sizes="448px" className="object-cover" />
        </div>
      )}
      <div className="grid gap-4 rounded-xl bg-ice/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <DetailItem label="Status" value={EVENT_STATUS_LABELS[displayStatus]} />
        <DetailItem label="Category" value={formatCategory(event.category)} />
        <DetailItem label="Dates" value={formatEventDate(event.start_date, event.end_date)} />
        <DetailItem label="Region" value={event.region} />
        <DetailItem label="City" value={event.city} />
        <DetailItem label="Country" value={event.country} />
        <DetailItem label="Venue" value={event.venue || "Not specified"} />
        <DetailItem label="Estimated players" value={event.estimated_players ?? "Not specified"} />
        <DetailItem
          label="Participation price"
          value={
            typeof event.price_cents === "number" && event.price_cents > 0
              ? `${formatEuros(event.price_cents, event.currency ?? "EUR")}${
                  event.pricing_track ? ` · ${PRICING_TRACK_LABELS[event.pricing_track]}` : ""
                }`
              : "Not configured"
          }
        />
        <DetailItem label="Approved direct budget" value={formatEuros(event.budget_cents ?? 0)} />
        <DetailItem label="Financial status" value={event.financial_status ?? "pending"} />
        <DetailItem label="Settlement status" value={event.settlement_status ?? "pending"} />
        <DetailItem label="Manager" value={`You${event.manager_staff_id ? "" : " (not assigned)"}`} />
        <DetailItem
          label="Settlement paid"
          value={event.settlement_paid_at ? formatDateTime(event.settlement_paid_at) : "Not paid yet"}
        />
        <DetailItem
          label="Staff payout"
          value={
            typeof event.staff_payout_amount_cents === "number"
              ? formatEuros(event.staff_payout_amount_cents)
              : "Not finalized"
          }
        />
        <DetailItem
          label="Company share"
          value={
            typeof event.company_share_cents === "number"
              ? formatEuros(event.company_share_cents)
              : "Not finalized"
          }
        />
        <DetailItem label="Created" value={event.created_at ? formatDateTime(event.created_at) : "—"} />
        <DetailItem label="Updated" value={event.updated_at ? formatDateTime(event.updated_at) : "—"} />
        {event.description && (
          <div className="sm:col-span-2 lg:col-span-4">
            <DetailItem label="Description" value={<span className="whitespace-pre-wrap">{event.description}</span>} />
          </div>
        )}
        <div className="sm:col-span-2 lg:col-span-4">
          <DetailItem
            label="Event information link"
            value={
              event.external_url ? (
                <a href={event.external_url} target="_blank" rel="noopener noreferrer" className="inline-flex break-all font-600 text-brand-ink hover:underline">
                  {event.external_url} <ExternalLink size={13} className="ml-1 shrink-0" />
                </a>
              ) : (
                "Not provided"
              )
            }
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/admin/accounting?tab=settlements&event=${event.id}`} className="btn btn-secondary btn-sm">
          Open in Accounting
        </Link>
      </div>
    </div>
  );
}
