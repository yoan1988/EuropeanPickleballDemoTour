import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, CheckCircle2, Clock, XCircle } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import { getEventPricingData, getMarketCountries } from "@/lib/event-pricing";
import { getShippingLocations } from "@/lib/shipping";
import {
  getEventProposals,
  PROPOSAL_STATUS_LABELS,
  PROPOSAL_STATUS_STYLES,
} from "@/lib/event-proposals";
import EventProposalForm from "@/components/admin/EventProposalForm";
import { formatDateTime, formatEventDate } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Propose event",
  robots: { index: false, follow: false },
};

const ERROR_MESSAGES: Record<string, string> = {
  missing: "Event proposal was not found.",
  invalid: "This event proposal has already been reviewed.",
  staff: "The proposing staff account is no longer active.",
  config: "Event pricing or shipping location is missing for this region/country. Admin must configure it before approval.",
  note: "Add a note for staff before rejecting the proposal.",
  save: "Could not save the event proposal. Please try again.",
};

export default async function StaffEventProposalPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; error?: string }>;
}) {
  const context = await requireStaffContext();
  if (context.role !== "staff" || !context.staff) {
    redirect("/admin/events/new");
  }
  const params = await searchParams;
  const [countries, pricing, shippingLocations, proposals] = await Promise.all([
    getMarketCountries(),
    getEventPricingData(),
    getShippingLocations(true),
    getEventProposals({ staffId: context.staff.id }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">
          Event pipeline
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          Propose event
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          Propose a new tour stop with the complete event details. Admin receives a dashboard notification and reviews the proposal. Once approved, the event is published to the schedule with you as event manager.
        </p>
      </div>

      {params.submitted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Event proposal submitted for admin review.
        </div>
      )}
      {params.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {ERROR_MESSAGES[params.error] ?? ERROR_MESSAGES.save}
        </div>
      )}

      <EventProposalForm
        staffEmail={context.user.email ?? context.staff.email}
        countries={countries}
        regions={pricing.rows}
        pricingMap={pricing.map}
        shippingLocations={shippingLocations}
      />

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-800 uppercase text-navy">
              My event proposals ({proposals.length})
            </h2>
            <p className="mt-1 text-sm text-muted">
              Track pending, approved and rejected event proposals.
            </p>
          </div>
        </div>
        {proposals.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center text-sm text-muted">
            No event proposals yet. Submit your first event above.
          </p>
        ) : (
          <div className="space-y-3">
            {proposals.map((proposal) => (
              <article key={proposal.id} className={`rounded-2xl border bg-white p-5 shadow-soft ${proposal.status === "pending" ? "border-amber-200 needs-action" : "border-line"}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] ${PROPOSAL_STATUS_STYLES[proposal.status]}`}>
                        {PROPOSAL_STATUS_LABELS[proposal.status]}
                      </span>
                      <span className="rounded-full bg-ice px-2.5 py-0.5 text-xs font-600 text-muted">
                        {proposal.category.replaceAll("_", " ")}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-2xl font-800 uppercase leading-tight text-navy">
                      {proposal.title}
                    </h3>
                    <p className="mt-1 text-xs text-muted">
                      {formatEventDate(proposal.start_date, proposal.end_date)} · {proposal.city}, {proposal.country}
                      {proposal.venue ? ` · ${proposal.venue}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Budget {formatEuros(proposal.budget_cents)} · Submitted {formatDateTime(proposal.created_at)}
                      {proposal.reviewed_at ? ` · Reviewed ${formatDateTime(proposal.reviewed_at)}` : ""}
                    </p>
                    {proposal.admin_note && (
                      <p className={`mt-3 rounded-xl px-3 py-2 text-xs ${proposal.status === "rejected" ? "border border-red-200 bg-red-50 text-red-800" : "bg-ice text-navy"}`}>
                        Admin note: {proposal.admin_note}
                      </p>
                    )}
                    {proposal.status === "approved" && proposal.created_event_id && (
                      <Link href={`/admin/accounting?tab=settlements&event=${proposal.created_event_id}`} className="mt-3 inline-flex items-center gap-1.5 text-xs font-600 text-brand hover:underline">
                        <CalendarDays size={14} /> Open event in Accounting
                      </Link>
                    )}
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ice text-brand">
                    {proposal.status === "pending" ? <Clock size={18} /> : proposal.status === "approved" ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
