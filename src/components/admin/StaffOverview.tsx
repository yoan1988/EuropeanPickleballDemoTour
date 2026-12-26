import Link from "next/link";
import { ArrowRight, BookOpen, CalendarPlus, Wallet } from "lucide-react";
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

export default async function StaffOverview({
  staff,
}: {
  staff: { id: string; email: string; regions: string[]; countries: string[] };
}) {
  const settlements = await getEventSettlements({ managerStaffId: staff.id });
  const paymentRequests = await getStaffPaymentRequests({ staffId: staff.id });
  const totalPaidRevenue = settlements.reduce((sum, item) => sum + item.paidRevenueCents, 0);
  const totalExpenses = settlements.reduce((sum, item) => sum + item.approvedDeductibleCents, 0);
  const totalPendingExpenses = settlements.reduce((sum, item) => sum + item.pendingDirectCents, 0);
  const totalStaffShare = settlements.reduce((sum, item) => sum + item.staffShareCents, 0);
  const totalStaffPaidExpenses = settlements.reduce((sum, item) => sum + item.approvedStaffPaidCents, 0);
  const totalReimbursementDue = settlements.reduce((sum, item) => sum + item.staffReimbursementCents, 0);
  const totalPayout = settlements.reduce(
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
      : settlements.reduce(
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">Staff dashboard</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Welcome back</h1>
          <p className="mt-2 text-sm text-muted">
            Managed events, event costs and your 50/50 payout at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/events/propose" className="btn btn-primary btn-sm">
            <CalendarPlus size={15} /> Propose event
          </Link>
          <Link href="/admin/how-it-works" className="btn btn-secondary btn-sm">
            <BookOpen size={15} /> How it works
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">My events</p>
          <p className="mt-2 font-display text-4xl font-800 text-navy">{settlements.length}</p>
          <p className="mt-1 text-xs text-muted">{settlements.filter((item) => item.event.status === "completed").length} completed</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Paid event revenue</p>
          <p className="mt-2 font-display text-3xl font-800 text-navy">{formatEuros(totalPaidRevenue)}</p>
          <p className="mt-1 text-xs text-muted">Paid brand fees only</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Approved event expenses</p>
          <p className="mt-2 font-display text-3xl font-800 text-navy">{formatEuros(totalExpenses)}</p>
          <p className="mt-1 text-xs text-muted">Deductible direct costs</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Expected payout</p>
          <p className="mt-2 font-display text-3xl font-800 text-navy">{formatEuros(totalPayout)}</p>
          <p className="mt-1 text-xs text-muted">
            Share {formatEuros(totalStaffShare)} + staff-paid expenses {formatEuros(totalStaffPaidExpenses)}
            {paidOut > 0 ? ` · paid ${formatEuros(paidOut)}` : ""}
          </p>
        </div>
      </div>

      {totalPendingExpenses > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {formatEuros(totalPendingExpenses)} of direct expenses are still pending review and are not deducted yet.
        </div>
      )}

      <section className="rounded-2xl border border-brand/25 bg-brand/5 p-5 text-sm leading-relaxed text-navy sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">How your payout is calculated</h2>
        <p className="mt-2">
          <strong>Paid brand fees − approved deductible direct expenses = net event pool.</strong> The net pool is split 50/50 between the company and you. Approved expenses you paid within the approved budget are reimbursed separately on top of your 50% share. Events must be financially cleared before direct expenses can be added or approved; approved expenses can never exceed the budget or paid revenue. After the event is completed, request reimbursement in Accounting. Once settlement is ready, request your commission with an invoice addressed to the company. Admin pays offline and marks each request paid.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Link href="/admin/how-it-works" className="btn btn-secondary btn-sm">
            Read the full guide <ArrowRight size={14} />
          </Link>
          <Link href="/admin/accounting" className="btn btn-primary btn-sm">
            <Wallet size={15} /> Open Accounting
          </Link>
        </div>
      </section>

      <section id="payments" className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand">Your payments</p>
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
