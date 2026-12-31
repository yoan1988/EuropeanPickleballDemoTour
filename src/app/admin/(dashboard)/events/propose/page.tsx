import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  XCircle,
} from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import { getEventPricingData, getMarketCountries } from "@/lib/event-pricing";
import { countryAllowedByScope, getStaffEffectiveScope } from "@/lib/admin-scope";
import {
  getEventProposals,
  getStaffAssignedEvents,
  PROPOSAL_STATUS_LABELS,
  PROPOSAL_STATUS_STYLES,
} from "@/lib/event-proposals";
import StaffEventProposalPanel from "@/components/admin/StaffEventProposalPanel";
import EventDetails, { DetailItem } from "@/components/admin/EventDetails";
import EventFilterBar from "@/components/events/EventFilterBar";
import EventCalendar, { type CalendarEventItem } from "@/components/events/EventCalendar";
import ScheduleViewToggle from "@/components/events/ScheduleViewToggle";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { withdrawEventProposal } from "@/actions/event-proposals";
import CollapsibleCard from "@/components/ui/CollapsibleCard";
import { formatCategory, formatDateTime, formatEventDate } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";
import {
  EVENT_STATUS_LABELS,
  filterEvents,
  getEventDisplayStatus,
  getTodayIso,
  parseEventStatusFilter,
  parseScheduleView,
  toUrlSearchParams,
} from "@/lib/event-schedule";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Events",
  robots: { index: false, follow: false },
};

const ERROR_MESSAGES: Record<string, string> = {
  missing: "Event proposal was not found.",
  invalid: "This event proposal has already been reviewed.",
  staff: "The proposing staff account is no longer active.",
  config: "Event pricing or an active country receiving hub is missing for this country. Admin must configure it before approval.",
  note: "Add a note for staff before rejecting the proposal.",
  save: "Could not save the event proposal. Please try again.",
};

export default async function StaffEventsPage({
  searchParams,
}: {
  searchParams: Promise<{
    submitted?: string;
    updated?: string;
    withdrawn?: string;
    error?: string;
    status?: string;
    view?: string;
    month?: string;
  }>;
}) {
  const context = await requireStaffContext();
  if (context.role !== "staff" || !context.staff) {
    redirect("/admin/events");
  }
  const params = await searchParams;
  const [marketCountries, pricing, proposals, assignedEvents, staffScope] = await Promise.all([
    getMarketCountries(),
    getEventPricingData(),
    getEventProposals({ staffId: context.staff.id }),
    getStaffAssignedEvents(context.staff.id),
    getStaffEffectiveScope(context.staff),
  ]);
  const search = toUrlSearchParams(params);
  const todayIso = getTodayIso();
  const statusFilter = parseEventStatusFilter(search.get("status"));
  const view = parseScheduleView(search);
  const filteredAssigned = filterEvents(
    assignedEvents,
    { category: "all", status: statusFilter, region: "all", country: "all" },
    todayIso,
  );
  const currentUrl = `/admin/events/propose${search.toString() ? `?${search.toString()}` : ""}`;
  const calendarItems: CalendarEventItem[] = filteredAssigned.map((event) => ({
    id: event.id,
    title: event.title,
    start_date: event.start_date,
    end_date: event.end_date,
    category: event.category,
    displayStatus: getEventDisplayStatus(event, todayIso),
    href: `/admin/events/assigned/${event.id}?returnTo=${encodeURIComponent(currentUrl)}`,
    city: event.city,
    country: event.country,
  }));

  const allowedRegions = pricing.rows.filter((region) =>
    staffScope.regions.includes(region.regionCode),
  );
  const allowedCountries = marketCountries.filter((country) =>
    countryAllowedByScope(staffScope, country),
  );
  const defaultCountry = allowedCountries[0];
  const defaultRegion =
    defaultCountry?.region_code && allowedRegions.some((region) => region.regionCode === defaultCountry.region_code)
      ? defaultCountry.region_code
      : allowedRegions[0]?.regionCode;
  const sortedProposals = [...proposals].sort((a, b) => {
    const order = { pending: 0, approved: 1, rejected: 2 } as const;
    const diff = order[a.status] - order[b.status];
    if (diff !== 0) return diff;
    return b.created_at.localeCompare(a.created_at);
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand-ink">
          Staff workspace
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          Events
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          See your assigned events and proposed events with all event data. Expand an event or proposal to view full details, or propose a new event inside your assigned region and country scope for admin approval.
        </p>
      </div>

      {params.submitted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Event proposal submitted for admin review.
        </div>
      )}
      {params.updated && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Event proposal updated and sent back to admin review.
        </div>
      )}
      {params.withdrawn && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Event proposal withdrawn.
        </div>
      )}
      {params.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {ERROR_MESSAGES[params.error] ?? ERROR_MESSAGES.save}
        </div>
      )}

      <StaffEventProposalPanel
        staffEmail={context.user.email ?? context.staff.email}
        countries={allowedCountries}
        regions={allowedRegions}
        defaultRegion={defaultRegion}
        defaultCountry={defaultCountry?.name}
        pricingMap={pricing.map}
      />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-800 uppercase text-navy">
              Assigned events ({assignedEvents.length})
            </h2>
            <p className="mt-1 text-sm text-muted">
              Events where you are assigned as event manager. Expand each event to see all data, or switch to the calendar view.
            </p>
          </div>
          <ScheduleViewToggle />
        </div>
        <EventFilterBar fields={["status"]} />
        {view === "calendar" ? (
          <EventCalendar events={calendarItems} todayIso={todayIso} />
        ) : assignedEvents.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center text-sm text-muted">
            No events assigned yet. Approved proposals and admin-assigned events appear here.
          </p>
        ) : filteredAssigned.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center text-sm text-muted">
            No assigned events match this status filter.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredAssigned.map((event) => (
              <CollapsibleCard
                key={event.id}
                title={event.title}
                description={`${formatEventDate(event.start_date, event.end_date)} · ${event.city}, ${event.country} · ${formatCategory(event.category)} · ${EVENT_STATUS_LABELS[getEventDisplayStatus(event, todayIso)]}`}
                icon={CalendarDays}
                openLabel="View event details"
                closeLabel="Hide event details"
              >
                <EventDetails event={event} todayIso={todayIso} />
              </CollapsibleCard>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-800 uppercase text-navy">
            My event proposals ({sortedProposals.length})
          </h2>
          <p className="mt-1 text-sm text-muted">
            Pending, approved and rejected proposals you submitted. Expand each proposal to see all data and admin feedback.
          </p>
        </div>
        {sortedProposals.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center text-sm text-muted">
            No event proposals yet. Use the Propose an event button above.
          </p>
        ) : (
          <div className="space-y-3">
            {sortedProposals.map((proposal) => (
              <CollapsibleCard
                key={proposal.id}
                title={proposal.title}
                description={`${formatEventDate(proposal.start_date, proposal.end_date)} · ${proposal.city}, ${proposal.country} · ${formatCategory(proposal.category)} · ${PROPOSAL_STATUS_LABELS[proposal.status]}`}
                icon={
                  proposal.status === "pending"
                    ? Clock
                    : proposal.status === "approved"
                      ? CheckCircle2
                      : XCircle
                }
                openLabel="View proposal details"
                closeLabel="Hide proposal details"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] ${PROPOSAL_STATUS_STYLES[proposal.status]}`}>
                      {PROPOSAL_STATUS_LABELS[proposal.status]}
                    </span>
                    <span className="rounded-full bg-ice px-2.5 py-0.5 text-xs font-600 text-navy">
                      {formatCategory(proposal.category)}
                    </span>
                  </div>
                  {proposal.image_url && (
                    <div className="relative h-44 w-full overflow-hidden rounded-xl bg-mist sm:max-w-md">
                      <Image src={proposal.image_url} alt={proposal.title} fill sizes="448px" className="object-cover" />
                    </div>
                  )}
                  <div className="grid gap-4 rounded-xl bg-ice/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
                    <DetailItem label="Status" value={PROPOSAL_STATUS_LABELS[proposal.status]} />
                    <DetailItem label="Category" value={formatCategory(proposal.category)} />
                    <DetailItem label="Dates" value={formatEventDate(proposal.start_date, proposal.end_date)} />
                    <DetailItem label="Region" value={proposal.region} />
                    <DetailItem label="City" value={proposal.city} />
                    <DetailItem label="Country" value={proposal.country} />
                    <DetailItem label="Venue" value={proposal.venue || "Not specified"} />
                    <DetailItem label="Estimated players" value={proposal.estimated_players ?? "Not specified"} />
                    <DetailItem label="Approved direct budget" value={formatEuros(proposal.budget_cents)} />
                    <DetailItem label="Submitted" value={formatDateTime(proposal.created_at)} />
                    <DetailItem
                      label="Reviewed"
                      value={proposal.reviewed_at ? `${formatDateTime(proposal.reviewed_at)}${proposal.reviewed_by_email ? ` · ${proposal.reviewed_by_email}` : ""}` : "Not reviewed yet"}
                    />
                    <DetailItem label="Proposed by" value={context.user.email ?? context.staff?.email ?? ""} />
                    {proposal.description && (
                      <div className="sm:col-span-2 lg:col-span-4">
                        <DetailItem label="Description" value={<span className="whitespace-pre-wrap">{proposal.description}</span>} />
                      </div>
                    )}
                    <div className="sm:col-span-2 lg:col-span-4">
                      <DetailItem
                        label="Event information link"
                        value={
                          proposal.external_url ? (
                            <a href={proposal.external_url} target="_blank" rel="noopener noreferrer" className="inline-flex break-all font-600 text-brand-ink hover:underline">
                              {proposal.external_url} <ExternalLink size={13} className="ml-1 shrink-0" />
                            </a>
                          ) : (
                            "Not provided"
                          )
                        }
                      />
                    </div>
                  </div>
                  {proposal.admin_note && (
                    <p className={`rounded-xl px-4 py-3 text-sm ${proposal.status === "rejected" ? "border border-red-200 bg-red-50 text-red-800" : "bg-ice text-navy"}`}>
                      <strong>Admin note:</strong> {proposal.admin_note}
                    </p>
                  )}
                  {proposal.status === "approved" && proposal.created_event_id && (
                    <Link href={`/admin/accounting?tab=settlements&event=${proposal.created_event_id}`} className="btn btn-secondary btn-sm">
                      Open approved event in Accounting
                    </Link>
                  )}
                  {proposal.status !== "approved" && (
                    <div className="flex flex-wrap gap-2">
                    <Link href={`/admin/events/propose/${proposal.id}/edit`} className="btn btn-secondary btn-sm">
                      Edit proposal
                    </Link>
                    <form action={withdrawEventProposal}>
                      <input type="hidden" name="proposal_id" value={proposal.id} />
                      <ConfirmSubmitButton
                        message="Withdraw this event proposal? You can submit a new proposal afterwards."
                        ariaLabel="Withdraw event proposal"
                        className="btn btn-secondary btn-sm text-red-700"
                      >
                        Withdraw proposal
                      </ConfirmSubmitButton>
                    </form>
                    </div>
                  )}
                </div>
              </CollapsibleCard>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
