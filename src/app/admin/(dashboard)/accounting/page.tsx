import type { Metadata } from "next";
import Link from "next/link";
import { Download, ExternalLink, Receipt, Wallet } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_STATUS_LABELS,
  EXPENSE_STATUS_STYLES,
  EXPENSE_TYPE_LABELS,
  expenseAttachments,
  expenseEvent,
  getAllEventsForExpenses,
  getManagedEvents,
  getScopedExpenses,
  type ExpenseCategory,
  type ExpenseEventSummary,
} from "@/lib/accounting";
import ExpenseForm from "@/components/admin/ExpenseForm";
import AdminAlert from "@/components/admin/AdminAlert";
import PayoutRulesPanel from "@/components/admin/PayoutRulesPanel";
import { brandPaymentLabel, brandPaymentStyle, getEventBrandPayments } from "@/lib/event-payments";
import { formatDateTime } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";
import { isExpenseActionNeeded } from "@/lib/action-highlight";
import { getEventSettlements } from "@/lib/settlements";
import { markSettlementPaid, markSettlementReady } from "@/actions/settlements";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Accounting", robots: { index: false, follow: false } };

const SETTLEMENT_STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  ready: "bg-blue-100 text-blue-800",
  paid: "bg-emerald-100 text-emerald-700",
};
const SETTLEMENT_STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  ready: "Ready for payout",
  paid: "Paid",
};

export default async function AdminAccountingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireStaffContext();
  const params = await searchParams;
  const pick = (key: string) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  const isAdmin = context.role === "admin";
  const [expenses, eventsForForm, settlements] = await Promise.all([
    getScopedExpenses(context),
    isAdmin
      ? getAllEventsForExpenses()
      : context.staff?.id
        ? getManagedEvents(context.staff.id)
        : Promise.resolve([]),
    isAdmin
      ? getEventSettlements()
      : context.staff?.id
        ? getEventSettlements({ managerStaffId: context.staff.id })
        : Promise.resolve([]),
  ]);

  const paymentsByEvent = await getEventBrandPayments(eventsForForm.map((event) => event.id));
  const eventPaymentRows = eventsForForm.flatMap((event) =>
    (paymentsByEvent.get(event.id) ?? []).map((payment) => ({ event, payment })),
  );

  const filterEvent = pick("event");
  const filterCategory = pick("category");
  const filterStatus = pick("status");
  const filterType = ["direct_event", "company_non_deductible"].includes(pick("type")) ? pick("type") : "";
  const filterMonth = pick("month");
  const filtered = expenses.filter((expense) => {
    if (filterEvent && expense.event_id !== filterEvent) return false;
    if (filterType && expense.expense_type !== filterType) return false;
    if (filterCategory && expense.category !== filterCategory) return false;
    if (filterStatus === "pending_review") {
      if (expense.status !== "recorded" && expense.status !== "submitted") return false;
    } else if (filterStatus && expense.status !== filterStatus) return false;
    if (filterMonth && !expense.expense_date.startsWith(filterMonth)) return false;
    return true;
  });
  const visibleSettlements = filterEvent
    ? settlements.filter((item) => item.event.id === filterEvent)
    : settlements;

  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount_cents, 0);
  const missingReceipts = expenses.filter((item) => expenseAttachments(item).length === 0);
  const missingTotal = missingReceipts.reduce((sum, item) => sum + item.amount_cents, 0);
  const pendingReview = expenses.filter((item) => item.status === "submitted" || item.status === "recorded");
  const approvedTotal = expenses
    .filter((item) => item.status === "approved" || item.status === "reimbursed")
    .reduce((sum, item) => sum + item.amount_cents, 0);

  const eventById = new Map<string, ExpenseEventSummary>(eventsForForm.map((event) => [event.id, event]));
  if (isAdmin) {
    for (const event of await getAllEventsForExpenses()) eventById.set(event.id, event);
  }
  const countryOptions = Array.from(
    new Set(
      [
        ...Array.from(eventById.values()).map((event) => event.country),
        ...expenses.map((expense) => expenseEvent(expense)?.country ?? expense.country ?? ""),
      ].filter(Boolean),
    ),
  ).sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">Operations</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Accounting</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
            Event expenses, receipts, payout calculation and exports. {isAdmin ? "Only admin can approve expenses, mark settlements and export ZIP archives." : "You see expenses and settlements for events you manage."}
          </p>
        </div>
        <Link href="/admin/how-it-works" className="btn btn-secondary btn-sm">
          How it works
        </Link>
      </div>

      {pick("created") && <AdminAlert tone="success">Expense recorded.</AdminAlert>}
      {pick("deleted") && <AdminAlert tone="success">Expense deleted.</AdminAlert>}
      {pick("updated") && <AdminAlert tone="success">Expense updated.</AdminAlert>}
      {pick("settlement_ready") && <AdminAlert tone="success">Settlement marked ready for payout.</AdminAlert>}
      {pick("settlement_paid") && <AdminAlert tone="success">Settlement marked paid. Staff payout and company share were saved.</AdminAlert>}
      {pick("settlement_error") && (
        <AdminAlert tone="error">
          {pick("settlement_error") === "not_ready"
            ? "This event is not ready for settlement yet. Check the readiness reasons in the table."
            : "Could not update the settlement. Please try again."}
        </AdminAlert>
      )}
      {pick("error") && <AdminAlert tone="error">{pick("error")}</AdminAlert>}

      <PayoutRulesPanel />

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-800 uppercase text-navy">Event settlement</h2>
            <p className="mt-1 text-sm text-muted">
              Paid brand fees − approved deductible direct expenses = net event pool. Remaining pool is split 50/50 between company and event manager.
            </p>
          </div>
        </div>
        {visibleSettlements.length === 0 ? (
          <p className="mt-4 rounded-xl bg-ice px-4 py-4 text-sm text-muted">
            {isAdmin ? "No events available for settlement." : "No events assigned to you as manager yet."}
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[1120px] text-left text-sm">
              <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="py-2 pr-3">Event / manager</th>
                  <th className="py-2 pr-3 text-right">Paid revenue</th>
                  <th className="py-2 pr-3 text-right">Approved direct</th>
                  <th className="py-2 pr-3 text-right">Pending direct</th>
                  <th className="py-2 pr-3 text-right">Net pool</th>
                  <th className="py-2 pr-3 text-right">Company 50%</th>
                  <th className="py-2 pr-3 text-right">Staff 50%</th>
                  <th className="py-2 pr-3 text-right">Reimburse staff</th>
                  <th className="py-2 pr-3 text-right">Staff total</th>
                  <th className="py-2">Status / action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visibleSettlements.map((item) => {
                  const status = item.storedStatus === "paid" ? "paid" : item.computedStatus;
                  const paid = item.storedStatus === "paid";
                  const staffTotal =
                    paid && typeof item.event.staff_payout_amount_cents === "number"
                      ? item.event.staff_payout_amount_cents
                      : item.staffTotalPayoutCents;
                  const companyShare =
                    paid && typeof item.event.company_share_cents === "number"
                      ? item.event.company_share_cents
                      : item.companyShareCents;
                  return (
                    <tr key={item.event.id} className="align-top">
                      <td className="py-3 pr-3">
                        <p className="font-600 text-navy">{item.event.title}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {item.event.status} · {item.managerEmail ?? "No staff manager assigned"}
                        </p>
                        {!paid && item.readinessReasons.length > 0 && (
                          <p className="mt-1 text-xs text-amber-800">{item.readinessReasons.join(" ")}</p>
                        )}
                        {item.openInvoiceCount > 0 && (
                          <p className="mt-1 text-xs text-muted">{formatEuros(item.openInvoiceCents)} in open invoices</p>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-right text-navy">{formatEuros(item.paidRevenueCents)}</td>
                      <td className="py-3 pr-3 text-right text-navy">{formatEuros(item.approvedDeductibleCents)}</td>
                      <td className="py-3 pr-3 text-right text-amber-800">{formatEuros(item.pendingDirectCents)}</td>
                      <td className={`py-3 pr-3 text-right font-600 ${item.netPoolCents < 0 ? "text-red-700" : "text-navy"}`}>
                        {formatEuros(item.netPoolCents)}
                      </td>
                      <td className="py-3 pr-3 text-right text-navy">{formatEuros(companyShare)}</td>
                      <td className="py-3 pr-3 text-right text-navy">{formatEuros(item.staffShareCents)}</td>
                      <td className="py-3 pr-3 text-right text-navy">{formatEuros(item.staffReimbursementCents)}</td>
                      <td className="py-3 pr-3 text-right font-700 text-navy">{formatEuros(staffTotal)}</td>
                      <td className="py-3">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] ${SETTLEMENT_STATUS_STYLE[status]}`}>
                          {SETTLEMENT_STATUS_LABEL[status]}
                        </span>
                        {paid && item.paidAt && (
                          <p className="mt-1 text-xs text-muted">Paid {formatDateTime(item.paidAt)}</p>
                        )}
                        {isAdmin && !paid && item.ready && item.storedStatus === "pending" && (
                          <form action={markSettlementReady} className="mt-2">
                            <input type="hidden" name="event_id" value={item.event.id} />
                            <button type="submit" className="btn btn-secondary btn-sm">Mark ready</button>
                          </form>
                        )}
                        {isAdmin && !paid && item.ready && item.storedStatus === "ready" && (
                          <form action={markSettlementPaid} className="mt-2">
                            <input type="hidden" name="event_id" value={item.event.id} />
                            <button type="submit" className="btn btn-primary btn-sm">Mark payout paid</button>
                          </form>
                        )}
                        {isAdmin && !item.managerStaffId && (
                          <Link href={`/admin/events/${item.event.id}`} className="mt-2 inline-block text-xs font-600 text-brand underline">
                            Assign manager
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {eventPaymentRows.length > 0 && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-xl font-800 uppercase text-navy">Brand payments for {isAdmin ? "events" : "your events"}</h2>
          <p className="mt-1 text-sm text-muted">Only Paid brand invoices count in event revenue. Open invoices are shown for follow-up but are not included in payout.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr><th className="py-2 pr-3">Event</th><th className="py-2 pr-3">Brand</th><th className="py-2 pr-3">Payment</th><th className="py-2">Invoice / quote</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {eventPaymentRows.map(({ event, payment }) => (
                  <tr key={`${event.id}-${payment.brandId}`}>
                    <td className="py-2.5 pr-3 text-xs font-600 text-navy">{event.title}</td>
                    <td className="py-2.5 pr-3 text-navy">{payment.brandName}</td>
                    <td className="py-2.5 pr-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.06em] ${brandPaymentStyle(payment.status)}`}>{brandPaymentLabel(payment.status)}</span>
                    </td>
                    <td className="py-2.5 text-xs text-muted">{payment.invoiceNumber ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
          <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Total recorded expenses</p>
          <p className="mt-2 font-display text-3xl font-800 text-navy">{formatEuros(totalExpenses)}</p>
          <p className="mt-1 text-xs text-muted">{expenses.length} item(s), event + company</p>
        </div>
        <div className={`rounded-2xl border p-4 shadow-soft ${missingReceipts.length ? "border-amber-200 bg-amber-50" : "border-line bg-white"}`}>
          <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Missing receipts</p>
          <p className="mt-2 font-display text-3xl font-800 text-navy">{missingReceipts.length}</p>
          <p className="mt-1 text-xs text-muted">{formatEuros(missingTotal)} without receipt</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
          <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Pending review</p>
          <p className="mt-2 font-display text-3xl font-800 text-navy">{pendingReview.length}</p>
          <p className="mt-1 text-xs text-muted">{formatEuros(pendingReview.reduce((sum, item) => sum + item.amount_cents, 0))}</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
          <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Approved / reimbursed</p>
          <p className="mt-2 font-display text-3xl font-800 text-navy">{formatEuros(approvedTotal)}</p>
          <p className="mt-1 text-xs text-muted">Includes non-deductible company costs</p>
        </div>
      </div>

      {isAdmin && missingReceipts.length > 0 && (
        <AdminAlert tone="warning">
          {missingReceipts.length} expense(s) still have no receipt attached. Add the receipts or keep the missing reason documented before approval.
        </AdminAlert>
      )}

      <ExpenseForm events={eventsForForm} isStaff={!isAdmin} />

      {isAdmin && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-xl font-800 uppercase text-navy">Export receipts (ZIP)</h2>
          <p className="mt-1 text-sm text-muted">Each archive contains all available receipt files plus expenses.csv. Missing receipts are flagged in the CSV.</p>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <form method="get" action="/admin/accounting/export" className="rounded-xl border border-line p-4">
              <input type="hidden" name="scope" value="event" />
              <label className="admin-label" htmlFor="export-event">Per event</label>
              <select id="export-event" name="value" required defaultValue="" className="admin-input">
                <option value="">Select event...</option>
                {Array.from(eventById.values()).map((event) => (
                  <option key={event.id} value={event.id}>{event.title}</option>
                ))}
              </select>
              <button type="submit" className="btn btn-secondary btn-sm mt-3"><Download size={14} /> Event ZIP</button>
            </form>
            <form method="get" action="/admin/accounting/export" className="rounded-xl border border-line p-4">
              <input type="hidden" name="scope" value="country" />
              <label className="admin-label" htmlFor="export-country">Per country</label>
              <select id="export-country" name="value" required defaultValue="" className="admin-input">
                <option value="">Select country...</option>
                {countryOptions.map((country) => <option key={country} value={country}>{country}</option>)}
              </select>
              <button type="submit" className="btn btn-secondary btn-sm mt-3"><Download size={14} /> Country ZIP</button>
            </form>
            <form method="get" action="/admin/accounting/export" className="rounded-xl border border-line p-4">
              <input type="hidden" name="scope" value="month" />
              <label className="admin-label" htmlFor="export-month">Per month (expense date)</label>
              <input id="export-month" name="value" type="month" required className="admin-input" />
              <button type="submit" className="btn btn-secondary btn-sm mt-3"><Download size={14} /> Month ZIP</button>
            </form>
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-xl font-800 uppercase text-navy">Expenses ({filtered.length})</h2>
          <form method="get" className="flex flex-wrap items-end gap-2">
            <div>
              <label className="admin-label" htmlFor="acc-filter-event">Event</label>
              <select id="acc-filter-event" name="event" defaultValue={filterEvent} className="admin-input h-9">
                <option value="">All events</option>
                {eventsForForm.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
              </select>
            </div>
            <div>
              <label className="admin-label" htmlFor="acc-filter-type">Type</label>
              <select id="acc-filter-type" name="type" defaultValue={filterType} className="admin-input h-9">
                <option value="">All types</option>
                <option value="direct_event">Deductible event cost</option>
                <option value="company_non_deductible">Non-deductible company cost</option>
              </select>
            </div>
            <div>
              <label className="admin-label" htmlFor="acc-filter-cat">Category</label>
              <select id="acc-filter-cat" name="category" defaultValue={filterCategory} className="admin-input h-9">
                <option value="">All</option>
                {(Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[]).map((value) => (
                  <option key={value} value={value}>{EXPENSE_CATEGORY_LABELS[value]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label" htmlFor="acc-filter-status">Status</label>
              <select id="acc-filter-status" name="status" defaultValue={filterStatus} className="admin-input h-9">
                <option value="">All</option>
                <option value="pending_review">Pending review</option>
                {Object.entries(EXPENSE_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div>
              <label className="admin-label" htmlFor="acc-filter-month">Month</label>
              <input id="acc-filter-month" name="month" type="month" defaultValue={filterMonth} className="admin-input h-9" />
            </div>
            <button type="submit" className="btn btn-secondary btn-sm">Filter</button>
            {(filterEvent || filterType || filterCategory || filterStatus || filterMonth) && <Link href="/admin/accounting" className="btn btn-secondary btn-sm">Reset</Link>}
          </form>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand"><Wallet size={22} /></span>
            <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No expenses found</h2>
            <p className="mt-2 text-sm text-muted">Add an expense above. Receipts and policy classification stay visible in the list.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((expense) => {
              const event = expenseEvent(expense);
              const attachments = expenseAttachments(expense);
              const isCompany = expense.expense_type === "company_non_deductible";
              return (
                <article key={expense.id} className={`rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5 ${isExpenseActionNeeded(expense, isAdmin ? "admin" : "staff") ? "needs-action" : ""}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-700 uppercase tracking-[0.06em] ${isCompany ? "bg-slate-100 text-slate-600" : "bg-emerald-100 text-emerald-700"}`}>
                          {EXPENSE_TYPE_LABELS[expense.expense_type] ?? expense.expense_type}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-700 uppercase tracking-[0.06em] ${EXPENSE_STATUS_STYLES[expense.status]}`}>{EXPENSE_STATUS_LABELS[expense.status]}</span>
                        {attachments.length === 0 && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-700 uppercase tracking-[0.06em] text-amber-800">Missing receipt</span>}
                      </div>
                      <h3 className="mt-2 font-display text-xl font-800 uppercase text-navy">{expense.description}</h3>
                      <p className="mt-1 text-xs text-muted">
                        {EXPENSE_CATEGORY_LABELS[expense.category] ?? expense.category} · {expense.expense_date} · {event ? `${event.title} · ${event.country}` : `Company${expense.country ? ` · ${expense.country}` : ""}`}
                        {expense.vendor ? ` · ${expense.vendor}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Paid by {expense.created_by_staff_id ? "staff (reimbursable)" : "company"} · By {expense.created_by_email ?? "Admin"} · {formatDateTime(expense.created_at)}
                      </p>
                      {expense.justification && (
                        <p className="mt-1 text-xs text-muted">
                          {expense.category === "other_event" ? "Pre-approval" : "Justification"}: {expense.justification}
                          {expense.pre_approved ? " · Confirmed" : ""}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <p className="font-display text-2xl font-800 text-navy">{formatEuros(expense.amount_cents)}</p>
                      <Link href={`/admin/accounting/expenses/${expense.id}`} className="btn btn-secondary btn-sm"><ExternalLink size={14} /> Open expense</Link>
                    </div>
                  </div>
                  {attachments.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {attachments.map((attachment) => (
                        <a key={attachment.id} href={`/api/expense-attachments/${attachment.id}`} className="inline-flex items-center gap-1 rounded-full bg-ice px-2.5 py-1 text-xs font-600 text-navy hover:bg-mist">
                          <Receipt size={12} /> {attachment.filename}
                        </a>
                      ))}
                    </div>
                  )}
                  {attachments.length === 0 && expense.missing_receipt_reason && (
                    <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Reason: {expense.missing_receipt_reason}</p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
