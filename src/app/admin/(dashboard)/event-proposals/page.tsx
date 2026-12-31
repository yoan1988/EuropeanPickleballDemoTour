import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, CalendarDays, CheckCircle2, ExternalLink, XCircle } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import {
  getEventProposals,
  PROPOSAL_STATUS_LABELS,
  PROPOSAL_STATUS_STYLES,
} from "@/lib/event-proposals";
import { approveEventProposal, rejectEventProposal } from "@/actions/event-proposals";
import { getEventPriceFor } from "@/lib/event-pricing";
import { getShippingLocations, resolveShippingLocation } from "@/lib/shipping";
import {
  getStaffEffectiveScopes,
  staffScopeAllowsWithScope,
} from "@/lib/admin-scope";
import { getStaffList } from "@/lib/admin-crm";
import AdminAlert from "@/components/admin/AdminAlert";
import AdminTabs from "@/components/admin/AdminTabs";

import { formatCategory, formatDateTime, formatEventDate } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Event proposals",
  robots: { index: false, follow: false },
};

const ERROR_MESSAGES: Record<string, string> = {
  missing: "Event proposal was not found.",
  invalid: "This event proposal has already been reviewed.",
  staff: "The proposing staff account is no longer active.",
  staff_scope: "The proposing staff member no longer has scope access to this region/country. Update the staff scope or reject the proposal.",
  config: "Event pricing or shipping location is missing for this proposal's region/country. Configure it in Settings first.",
  note: "Add a note for staff before rejecting the proposal.",
  save: "Could not save the event proposal. Please try again.",
};

export default async function AdminEventProposalsPage({
  searchParams,
}: {
  searchParams: Promise<{ approved?: string; rejected?: string; updated?: string; error?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const [allProposals, shippingLocations, staffList] = await Promise.all([
    getEventProposals(),
    getShippingLocations(true),
    getStaffList(),
  ]);
  const staffById = new Map(staffList.map((member) => [member.id, member]));
  const staffScopes = await getStaffEffectiveScopes(staffList);
  const proposals = [...allProposals].sort((a, b) => {
    const order = { pending: 0, approved: 1, rejected: 2 } as const;
    const diff = order[a.status] - order[b.status];
    if (diff !== 0) return diff;
    return b.created_at.localeCompare(a.created_at);
  });
  const configChecks = await Promise.all(
    proposals.map(async (proposal) => {
      if (proposal.status !== "pending") return null;
      const [pricing, shippingLocation] = await Promise.all([
        getEventPriceFor(proposal.region, proposal.category),
        Promise.resolve(resolveShippingLocation(shippingLocations, proposal.region, proposal.country)),
      ]);
      const staff = staffById.get(proposal.staff_id);
      const scope = staffScopes.get(proposal.staff_id);
      const staffScopeOk = Boolean(
        staff?.active &&
          scope &&
          staffScopeAllowsWithScope(scope, {
            region: proposal.region,
            country: proposal.country,
          }),
      );
      return {
        priceConfigured: Boolean(pricing),
        shippingConfigured: Boolean(shippingLocation),
        staffScopeOk,
        priceCents: pricing?.amountCents ?? null,
      };
    }),
  );
  const pendingCount = proposals.filter((proposal) => proposal.status === "pending").length;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/events" className="inline-flex items-center gap-1.5 text-sm font-600 text-muted hover:text-brand-ink">
          <ArrowLeft size={16} /> Back to events
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">Event pipeline</p>
            <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Event proposals</h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
              Review staff-submitted event proposals. Approved proposals are published to the schedule with the proposing staff member as event manager. Rejected proposals notify the staff member with your note.
            </p>
          </div>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-700 uppercase tracking-[0.06em] text-amber-800">
            {pendingCount} pending
          </span>
        </div>
      </div>

      <AdminTabs
        ariaLabel="Events workspace"
        tabs={[
          { href: "/admin/events", label: "Events" },
          { href: "/admin/event-proposals", label: "Proposals", active: true, badge: pendingCount },
          { href: "/admin/event-quality", label: "Quality" },
        ]}
      />

      {params.updated && <AdminAlert tone="success">Event proposal updated.</AdminAlert>}
      {params.approved && <AdminAlert tone="success">Event proposal approved, event published and staff notified.</AdminAlert>}
      {params.rejected && <AdminAlert tone="success">Event proposal rejected and staff notified.</AdminAlert>}
      {params.error && <AdminAlert tone="error">{ERROR_MESSAGES[params.error] ?? ERROR_MESSAGES.save}</AdminAlert>}

      {proposals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <CalendarDays className="mx-auto text-brand-ink" size={26} />
          <h2 className="mt-3 font-display text-2xl font-800 uppercase text-navy">No event proposals</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            When staff submit event proposals from the staff workspace, they appear here for review.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {proposals.map((proposal, index) => {
            const check = configChecks[index];
            return (
              <article key={proposal.id} className={`rounded-2xl border bg-white p-5 shadow-soft sm:p-6 ${proposal.status === "pending" ? "border-amber-200 needs-action" : "border-line"}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] ${PROPOSAL_STATUS_STYLES[proposal.status]}`}>
                        {PROPOSAL_STATUS_LABELS[proposal.status]}
                      </span>
                      <span className="rounded-full bg-ice px-2.5 py-0.5 text-xs font-600 text-navy">
                        {formatCategory(proposal.category)}
                      </span>
                      <span className="text-xs text-muted">
                        Proposed by {proposal.staff_email ?? "Staff"} · {formatDateTime(proposal.created_at)}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-3xl font-800 uppercase leading-tight text-navy">{proposal.title}</h2>
                    <p className="mt-1 text-sm font-600 text-navy">
                      {formatEventDate(proposal.start_date, proposal.end_date)} · {proposal.city}, {proposal.country}
                      {proposal.venue ? ` · ${proposal.venue}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Approved direct budget</p>
                    <p className="mt-1 font-display text-3xl font-800 text-navy">{formatEuros(proposal.budget_cents)}</p>
                    {check?.priceCents !== null && check?.priceCents !== undefined && (
                      <p className="mt-1 text-xs text-muted">Event price {formatEuros(check.priceCents)}</p>
                    )}
                  </div>
                </div>

                {proposal.image_url && (
                  <div className="relative mt-4 h-44 w-full overflow-hidden rounded-xl bg-mist sm:max-w-md">
                    <Image src={proposal.image_url} alt={proposal.title} fill sizes="448px" className="object-cover" />
                  </div>
                )}

                <div className="mt-4 grid gap-3 rounded-xl bg-ice/60 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">Region</p>
                    <p className="mt-1 text-navy">{proposal.region}</p>
                  </div>
                  <div>
                    <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">Estimated players</p>
                    <p className="mt-1 text-navy">{proposal.estimated_players ?? "Not specified"}</p>
                  </div>
                  <div className="lg:col-span-2">
                    <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">Event information link</p>
                    {proposal.external_url ? (
                      <a href={proposal.external_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1.5 break-all font-600 text-brand-ink hover:underline">
                        {proposal.external_url} <ExternalLink size={13} className="shrink-0" />
                      </a>
                    ) : (
                      <p className="mt-1 text-muted">Not provided</p>
                    )}
                  </div>
                  {proposal.description && (
                    <div className="sm:col-span-2 lg:col-span-4">
                      <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">Description</p>
                      <p className="mt-1 whitespace-pre-wrap leading-relaxed text-navy">{proposal.description}</p>
                    </div>
                  )}
                </div>

                {proposal.status === "pending" && check && (!check.priceConfigured || !check.shippingConfigured || !check.staffScopeOk) && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    <p className="font-700">Setup required before approval</p>
                    <p className="mt-1">
                      {!check.staffScopeOk && "The proposing staff member no longer has scope access to this region/country. Update staff scope or reject the proposal. "}
                      {!check.priceConfigured && "No event price is configured for this region/category. "}
                      {!check.shippingConfigured && "No shipping location is configured for this region/country. "}
                      {(!check.priceConfigured || !check.shippingConfigured) && (
                        <>
                          Configure it in{" "}
                          <Link href="/admin/settings" className="font-700 underline">Settings</Link> before approving.
                        </>
                      )}
                    </p>
                  </div>
                )}

                {proposal.status === "pending" ? (
                  <div className="mt-5 grid gap-4 border-t border-line pt-4 lg:grid-cols-2">
                    <form action={approveEventProposal} className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                      <input type="hidden" name="proposal_id" value={proposal.id} />
                      <div className="mb-3">
                        <Link href={`/admin/event-proposals/${proposal.id}/edit`} className="btn btn-secondary btn-sm">Edit proposal before approval</Link>
                      </div>
                      <p className="flex items-center gap-2 font-display text-sm font-800 uppercase text-navy">
                        <CheckCircle2 size={16} className="text-emerald-700" /> Approve &amp; publish
                      </p>
                      <div className="mt-3">
                        <label className="admin-label" htmlFor={`proposal-approve-note-${proposal.id}`}>Admin note (optional)</label>
                        <input id={`proposal-approve-note-${proposal.id}`} name="admin_note" maxLength={1000} className="admin-input" placeholder="Internal note or message to staff" />
                      </div>
                      <button type="submit" className="btn btn-primary btn-sm mt-3" disabled={!check?.priceConfigured || !check?.shippingConfigured || !check?.staffScopeOk}>
                        <CheckCircle2 size={15} /> Approve &amp; publish event
                      </button>
                    </form>
                    <form action={rejectEventProposal} className="rounded-xl border border-red-200 bg-red-50/40 p-4">
                      <input type="hidden" name="proposal_id" value={proposal.id} />
                      <p className="flex items-center gap-2 font-display text-sm font-800 uppercase text-navy">
                        <XCircle size={16} className="text-red-700" /> Reject proposal
                      </p>
                      <div className="mt-3">
                        <label className="admin-label" htmlFor={`proposal-reject-note-${proposal.id}`}>Reason for staff *</label>
                        <textarea id={`proposal-reject-note-${proposal.id}`} name="admin_note" rows={2} required maxLength={1000} className="admin-input" placeholder="Explain what needs to change..." />
                      </div>
                      <button type="submit" className="btn btn-secondary btn-sm mt-3 text-red-700">
                        <XCircle size={15} /> Reject proposal
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className={`mt-4 rounded-xl border px-4 py-3 text-sm ${proposal.status === "approved" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900"}`}>
                    <p className="font-700">
                      {proposal.status === "approved" ? "Approved" : "Rejected"}
                      {proposal.reviewed_at ? ` by ${proposal.reviewed_by_email ?? "Admin"} · ${formatDateTime(proposal.reviewed_at)}` : ""}
                    </p>
                    {proposal.admin_note && <p className="mt-1">{proposal.admin_note}</p>}
                    {proposal.status === "approved" && proposal.created_event_id && (
                      <Link href={`/admin/events/${proposal.created_event_id}`} className="mt-2 inline-flex items-center gap-1.5 font-600 text-brand-ink hover:underline">
                        Open published event <ExternalLink size={13} />
                      </Link>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
