import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, Wallet } from "lucide-react";
import { getEventSettlements } from "@/lib/settlements";
import { formatEuros } from "@/lib/pricing";
import { formatEventDate } from "@/lib/format";

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  ready: "bg-blue-100 text-blue-800",
  paid: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-slate-100 text-slate-600",
};

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  ready: "Ready for payout",
  paid: "Paid",
  cancelled: "Cancelled",
};

export default async function StaffOverview({
  staff,
}: {
  staff: { id: string; email: string; regions: string[]; countries: string[] };
}) {
  const settlements = await getEventSettlements({ managerStaffId: staff.id });
  const totalPaidRevenue = settlements.reduce((sum, item) => sum + item.paidRevenueCents, 0);
  const totalExpenses = settlements.reduce((sum, item) => sum + item.approvedDeductibleCents, 0);
  const totalPendingExpenses = settlements.reduce((sum, item) => sum + item.pendingDirectCents, 0);
  const totalStaffShare = settlements.reduce((sum, item) => sum + item.staffShareCents, 0);
  const totalReimbursement = settlements.reduce((sum, item) => sum + item.staffReimbursementCents, 0);
  const totalPayout = settlements.reduce(
    (sum, item) =>
      sum +
      (item.storedStatus === "paid" && typeof item.event.staff_payout_amount_cents === "number"
        ? item.event.staff_payout_amount_cents
        : item.staffTotalPayoutCents),
    0,
  );
  const paidOut = settlements.reduce(
    (sum, item) =>
      sum + (item.storedStatus === "paid" ? item.event.staff_payout_amount_cents ?? item.staffTotalPayoutCents : 0),
    0,
  );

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
        <Link href="/admin/how-it-works" className="btn btn-secondary btn-sm">
          <BookOpen size={15} /> How it works
        </Link>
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
            Share {formatEuros(totalStaffShare)} + expenses {formatEuros(totalReimbursement)}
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
          <strong>Paid brand fees − approved deductible direct expenses = net event pool.</strong> The net pool is split 50/50 between the company and you. Approved expenses you paid within the approved budget are reimbursed separately on top of your 50% share. Events must be financially cleared before direct expenses can be added or approved; approved expenses can never exceed the budget or paid revenue.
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

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-800 uppercase text-navy">My events</h2>
            <p className="mt-1 text-sm text-muted">Events where you are assigned as manager.</p>
          </div>
        </div>
        {settlements.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
            <CalendarDays className="mx-auto text-brand" size={26} />
            <h3 className="mt-3 font-display text-xl font-800 uppercase text-navy">No events assigned yet</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Admin assigns you as event manager from the Events page. Once assigned, your events and payout summary appear here.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {settlements.map((item) => {
              const status = item.event.status === "cancelled" ? "cancelled" : item.storedStatus === "paid" ? "paid" : item.computedStatus;
              const staffPayout =
                item.storedStatus === "paid" && typeof item.event.staff_payout_amount_cents === "number"
                  ? item.event.staff_payout_amount_cents
                  : item.staffTotalPayoutCents;
              const companyShare =
                item.storedStatus === "paid" && typeof item.event.company_share_cents === "number"
                  ? item.event.company_share_cents
                  : item.companyShareCents;
              return (
                <article key={item.event.id} className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-2xl font-800 uppercase leading-tight text-navy">{item.event.title}</h3>
                      <p className="mt-1 text-xs text-muted">
                        {formatEventDate(item.event.start_date, item.event.end_date)} · {item.event.city}, {item.event.country}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.06em] ${STATUS_STYLE[status]}`}>
                      {STATUS_LABEL[status]}
                    </span>
                  </div>
                  <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl bg-ice p-3">
                      <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">Paid brand fees</p>
                      <p className="mt-1 font-display text-xl font-800 text-navy">{formatEuros(item.paidRevenueCents)}</p>
                    </div>
                    <div className="rounded-xl bg-ice p-3">
                      <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">Approved direct costs</p>
                      <p className="mt-1 font-display text-xl font-800 text-navy">{formatEuros(item.approvedDeductibleCents)}</p>
                    </div>
                    <div className="rounded-xl bg-ice p-3">
                      <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-muted">Net event pool</p>
                      <p className="mt-1 font-display text-xl font-800 text-navy">{formatEuros(item.netPoolCents)}</p>
                    </div>
                    <div className="rounded-xl bg-emerald-50 p-3">
                      <p className="text-[0.68rem] font-700 uppercase tracking-[0.06em] text-emerald-800">Your total payout</p>
                      <p className="mt-1 font-display text-xl font-800 text-emerald-900">{formatEuros(staffPayout)}</p>
                      <p className="mt-1 text-[0.68rem] text-emerald-800">
                        Share {formatEuros(item.staffShareCents)} + reimbursement {formatEuros(item.staffReimbursementCents)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted">
                    <span>Company share: <strong className="text-navy">{formatEuros(companyShare)}</strong></span>
                    <span>Staff share 50%: <strong className="text-navy">{formatEuros(item.staffShareCents)}</strong></span>
                    <span>Expense reimbursement: <strong className="text-navy">{formatEuros(item.staffReimbursementCents)}</strong></span>
                    {item.pendingDirectCents > 0 && (
                      <span className="text-amber-800">Pending expenses (not deducted): <strong>{formatEuros(item.pendingDirectCents)}</strong></span>
                    )}
                  </div>
                  {item.event.settlement_paid_at && (
                    <p className="mt-2 text-xs text-emerald-700">Payout marked paid {formatEuros(staffPayout)} on {new Date(item.event.settlement_paid_at).toLocaleDateString("en-GB")}.</p>
                  )}
                  {status !== "paid" && item.readinessReasons.length > 0 && (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      <strong>Not ready for settlement:</strong> {item.readinessReasons.join(" ")}
                    </div>
                  )}
                  <div className="mt-3">
                    <Link href={`/admin/accounting?event=${item.event.id}`} className="btn btn-secondary btn-sm">
                      Open in Accounting <ArrowRight size={14} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
