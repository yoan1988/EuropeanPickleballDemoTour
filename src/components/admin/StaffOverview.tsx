import Link from "next/link";
import { BookOpen, CalendarPlus, Wallet } from "lucide-react";
import { getEventSettlements } from "@/lib/settlements";
import {
  PAYMENT_REQUEST_STATUS_LABELS,
  PAYMENT_REQUEST_STATUS_STYLES,
  PAYMENT_REQUEST_TYPE_LABELS,
  getStaffPaymentRequests,
  paymentRequestEvent,
} from "@/lib/staff-payments";
import { formatEuros } from "@/lib/pricing";
import { formatDateTime } from "@/lib/format";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminStatCard from "@/components/admin/AdminStatCard";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function StaffOverview({
  staff,
}: {
  staff: { id: string; email: string; regions: string[]; countries: string[] };
}) {
  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);
  const [settlements, paymentRequests, newEnquiriesRes, dueFollowUpsRes, inboxRes, notesRes] = await Promise.all([
    getEventSettlements({ managerStaffId: staff.id }),
    getStaffPaymentRequests({ staffId: staff.id }),
    admin.from("enquiries").select("id", { count: "exact", head: true }).eq("assigned_staff_id", staff.id).eq("status", "new"),
    admin.from("enquiries").select("id", { count: "exact", head: true }).eq("assigned_staff_id", staff.id).neq("status", "done").neq("status", "archived").not("next_action_date", "is", null).lte("next_action_date", today),
    admin.from("email_messages").select("id", { count: "exact", head: true }).eq("direction", "inbound").eq("assigned_staff_id", staff.id).is("handled_at", null),
    admin.from("pipeline_note_threads").select("id", { count: "exact", head: true }).eq("staff_unread", true).or(`to_staff_id.eq.${staff.id},created_by_staff_id.eq.${staff.id}`),
  ]);
  const activeSettlements = settlements.filter((item) => item.event.status !== "cancelled");
  const totalPaidRevenue = activeSettlements.reduce((sum, item) => sum + item.paidRevenueCents, 0);
  const totalExpenses = activeSettlements.reduce((sum, item) => sum + item.approvedDeductibleCents, 0);
  const totalPendingExpenses = activeSettlements.reduce((sum, item) => sum + item.pendingDirectCents, 0);
  const totalStaffShare = activeSettlements.reduce((sum, item) => sum + item.staffShareCents, 0);
  const totalStaffPaidExpenses = activeSettlements.reduce((sum, item) => sum + item.approvedStaffPaidCents, 0);
  const totalReimbursementDue = activeSettlements.reduce((sum, item) => sum + item.staffReimbursementCents, 0);
  const totalPayout = activeSettlements.reduce(
    (sum, item) =>
      sum +
      (item.storedStatus === "paid" && typeof item.event.staff_payout_amount_cents === "number"
        ? item.event.staff_payout_amount_cents
        : item.staffTotalPayoutCents),
    0,
  );
  const paidRequestTotal = paymentRequests
    .filter((request) => request.status === "paid")
    .reduce((sum, request) => sum + request.amount_cents, 0);
  const paidOut =
    paidRequestTotal > 0
      ? paidRequestTotal
      : activeSettlements.reduce(
          (sum, item) =>
            sum + (item.storedStatus === "paid" ? item.event.staff_payout_amount_cents ?? item.staffTotalPayoutCents : 0),
          0,
        );
  const pendingRequests = paymentRequests.filter((request) => request.status === "pending");
  const pendingRequestTotal = pendingRequests.reduce((sum, request) => sum + request.amount_cents, 0);
  const commissionEligible = settlements.filter(
    (item) =>
      item.ready &&
      item.staffShareCents > 0 &&
      !paymentRequests.some(
        (request) =>
          request.event_id === item.event.id &&
          request.request_type === "commission" &&
          (request.status === "pending" || request.status === "paid"),
      ),
  ).length;

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Staff dashboard"
        title="Welcome back"
        description="Managed events, event costs and your 50/50 payout at a glance."
        actions={
          <>
            <Link href="/admin/events/propose" className="btn btn-primary btn-sm">
              <CalendarPlus size={15} /> Events
            </Link>
            <Link href="/admin/how-it-works" className="btn btn-secondary btn-sm">
              <BookOpen size={15} /> How it works
            </Link>
          </>
        }
      />

      <section>
        <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand-ink">My work today</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard label="New enquiries" value={newEnquiriesRes.count ?? 0} hint="Assigned to you" href="/admin/enquiries?status=new" tone={(newEnquiriesRes.count ?? 0) > 0 ? "amber" : "default"} />
          <AdminStatCard label="Due / overdue follow-ups" value={dueFollowUpsRes.count ?? 0} hint="Assigned contacts" href="/admin/pipeline" tone={(dueFollowUpsRes.count ?? 0) > 0 ? "amber" : "default"} />
          <AdminStatCard label="Inbox awaiting reply" value={inboxRes.count ?? 0} hint="Assigned incoming emails" href="/admin/emails" tone={(inboxRes.count ?? 0) > 0 ? "amber" : "default"} />
          <AdminStatCard label="Unread team notes" value={notesRes.count ?? 0} hint="Admin ↔ staff notes" href="/admin/team-notes?unread=1" tone={(notesRes.count ?? 0) > 0 ? "amber" : "default"} />
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label="My events"
          value={settlements.length}
          hint={`${settlements.filter((item) => item.event.status === "completed").length} completed`}
        />
        <AdminStatCard
          label="Paid event revenue"
          value={formatEuros(totalPaidRevenue)}
          hint="Paid brand fees only"
        />
        <AdminStatCard
          label="Approved event expenses"
          value={formatEuros(totalExpenses)}
          hint="Deductible direct costs"
        />
        <AdminStatCard
          label="Expected payout"
          value={formatEuros(totalPayout)}
          hint={`Share ${formatEuros(totalStaffShare)} + staff-paid expenses ${formatEuros(totalStaffPaidExpenses)}${paidOut > 0 ? ` · paid ${formatEuros(paidOut)}` : ""}`}
        />
      </div>

      {totalPendingExpenses > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {formatEuros(totalPendingExpenses)} of direct expenses are still pending review and are not deducted yet.
        </div>
      )}

      <section id="payments" className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand-ink">Your payments</p>
            <h2 className="mt-1 font-display text-2xl font-800 uppercase text-navy">Payment requests</h2>
            <p className="mt-1 text-sm text-muted">Request reimbursement after event completion and commission with an invoice once settlement is ready.</p>
          </div>
          <Link href="/admin/accounting?tab=payments#payments" className="btn btn-primary btn-sm">
            <Wallet size={15} /> Open payments in Accounting
          </Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-ice p-3">
            <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Pending requests</p>
            <p className="mt-1 font-display text-2xl font-800 text-navy">{pendingRequests.length}</p>
            <p className="mt-1 text-xs text-muted">{formatEuros(pendingRequestTotal)} awaiting admin payment</p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3">
            <p className="text-xs font-700 uppercase tracking-[0.08em] text-emerald-800">Paid requests</p>
            <p className="mt-1 font-display text-2xl font-800 text-emerald-900">{formatEuros(paidRequestTotal)}</p>
            <p className="mt-1 text-xs text-emerald-800">{paymentRequests.filter((request) => request.status === "paid").length} request(s) paid</p>
          </div>
          <div className="rounded-xl bg-ice p-3">
            <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Ready to request</p>
            <p className="mt-1 font-display text-2xl font-800 text-navy">{formatEuros(totalReimbursementDue)}</p>
            <p className="mt-1 text-xs text-muted">Reimbursement due {commissionEligible > 0 ? `· ${commissionEligible} commission${commissionEligible > 1 ? "s" : ""} available` : ""}</p>
          </div>
        </div>
        {paymentRequests.length > 0 && (
          <div className="mt-4 space-y-2">
            {paymentRequests.slice(0, 5).map((request) => {
              const event = paymentRequestEvent(request);
              return (
                <div key={request.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="font-600 text-navy">
                      {PAYMENT_REQUEST_TYPE_LABELS[request.request_type]} · {event?.title ?? "Event"}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">{formatDateTime(request.created_at)} · {formatEuros(request.amount_cents)}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-700 ${PAYMENT_REQUEST_STATUS_STYLES[request.status]}`}>
                    {PAYMENT_REQUEST_STATUS_LABELS[request.status]}
                  </span>
                </div>
              );
            })}
            {paymentRequests.length > 5 && (
              <p className="text-xs text-muted">Showing 5 most recent payment requests.</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
