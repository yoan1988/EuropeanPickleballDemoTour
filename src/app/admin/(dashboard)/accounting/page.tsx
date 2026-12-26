import type { Metadata } from "next";
import Link from "next/link";
import { Download, ExternalLink, Receipt, Wallet } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_STATUS_LABELS,
  EXPENSE_STATUS_STYLES,
  expenseAttachments,
  expenseEvent,
  getAllEventsForExpenses,
  getManagedEvents,
  getScopedExpenses,
  type ExpenseEventSummary,
} from "@/lib/accounting";
import ExpenseForm from "@/components/admin/ExpenseForm";
import AdminAlert from "@/components/admin/AdminAlert";
import { brandPaymentLabel, brandPaymentStyle, getEventBrandPayments } from "@/lib/event-payments";
import { formatDateTime } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import { isExpenseActionNeeded } from "@/lib/action-highlight";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Accounting", robots: { index: false, follow: false } };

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
  const [expenses, eventsForForm] = await Promise.all([
    getScopedExpenses(context),
    isAdmin
      ? getAllEventsForExpenses()
      : context.staff?.id
        ? getManagedEvents(context.staff.id)
        : Promise.resolve([]),
  ]);

  const paymentsByEvent = await getEventBrandPayments(eventsForForm.map((event) => event.id));
  const eventPaymentRows = eventsForForm.flatMap((event) =>
    (paymentsByEvent.get(event.id) ?? []).map((payment) => ({ event, payment })),
  );
  let revenueRows: { event_id: string | null; amount_cents: number; status: string }[] = [];
  if (isAdmin) {
    const admin = createAdminClient();
    const { data } = await admin.from("brand_invoices").select("event_id, amount_cents, status");
    revenueRows = (data ?? []) as typeof revenueRows;
  }

  const filterEvent = pick("event");
  const filterCategory = pick("category");
  const filterStatus = pick("status");
  const filterMonth = pick("month");
  const filtered = expenses.filter((expense) => {
    if (filterEvent && expense.event_id !== filterEvent) return false;
    if (filterCategory && expense.category !== filterCategory) return false;
    if (filterStatus === "pending_review") {
      if (expense.status !== "recorded" && expense.status !== "submitted") return false;
    } else if (filterStatus && expense.status !== filterStatus) return false;
    if (filterMonth && !expense.expense_date.startsWith(filterMonth)) return false;
    return true;
  });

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

  const eventFinancials = isAdmin
    ? Array.from(eventById.values())
        .map((event) => {
          const invoices = revenueRows.filter((row) => row.event_id === event.id);
          const revenue = invoices.reduce((sum, row) => sum + row.amount_cents, 0);
          const paid = invoices.filter((row) => row.status === "paid").reduce((sum, row) => sum + row.amount_cents, 0);
          const costs = expenses.filter((expense) => expense.event_id === event.id).reduce((sum, expense) => sum + expense.amount_cents, 0);
          return { event, revenue, paid, costs };
        })
        .filter((row) => row.revenue > 0 || row.costs > 0)
    : [];

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">Operations</p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Accounting</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          Event and general expenses, receipts, approvals and exports. {isAdmin ? "Only admin can approve expenses and export ZIP archives." : "You see expenses for events you manage."}
        </p>
      </div>

      {pick("created") && <AdminAlert tone="success">Expense recorded.</AdminAlert>}
      {pick("deleted") && <AdminAlert tone="success">Expense deleted.</AdminAlert>}
      {pick("updated") && <AdminAlert tone="success">Expense updated.</AdminAlert>}
      {pick("error") && <AdminAlert tone="error">{pick("error")}</AdminAlert>}

      {eventPaymentRows.length > 0 && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-xl font-800 uppercase text-navy">Brand payments for {isAdmin ? "events" : "your events"}</h2>
          <p className="mt-1 text-sm text-muted">Paid brands appear automatically on the public event page with their linked demo paddles.</p>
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
          <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Total expenses</p>
          <p className="mt-2 font-display text-3xl font-800 text-navy">{formatEuros(totalExpenses)}</p>
          <p className="mt-1 text-xs text-muted">{expenses.length} item(s)</p>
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
          <p className="mt-1 text-xs text-muted">Reviewed and validated costs</p>
        </div>
      </div>

      {isAdmin && missingReceipts.length > 0 && (
        <AdminAlert tone="warning">
          {missingReceipts.length} expense(s) still have no receipt attached. Add the receipts or keep the missing reason documented before closing the month.
        </AdminAlert>
      )}

      <ExpenseForm events={eventsForForm} isStaff={!isAdmin} />

      {isAdmin && eventFinancials.length > 0 && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-xl font-800 uppercase text-navy">Event profitability</h2>
          <p className="mt-1 text-sm text-muted">Quoted/invoiced event revenue compared with recorded expenses. Paid revenue is shown separately.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="py-2 pr-3">Event</th>
                  <th className="py-2 pr-3">Invoiced / quoted</th>
                  <th className="py-2 pr-3">Paid</th>
                  <th className="py-2 pr-3">Expenses</th>
                  <th className="py-2">Balance (paid − costs)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {eventFinancials.map((row) => (
                  <tr key={row.event.id}>
                    <td className="py-2.5 pr-3 font-600 text-navy">{row.event.title}</td>
                    <td className="py-2.5 pr-3 text-navy">{formatEuros(row.revenue)}</td>
                    <td className="py-2.5 pr-3 text-navy">{formatEuros(row.paid)}</td>
                    <td className="py-2.5 pr-3 text-navy">{formatEuros(row.costs)}</td>
                    <td className={`py-2.5 font-600 ${row.paid - row.costs >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                      {formatEuros(row.paid - row.costs)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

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
              <label className="admin-label" htmlFor="acc-filter-cat">Category</label>
              <select id="acc-filter-cat" name="category" defaultValue={filterCategory} className="admin-input h-9">
                <option value="">All</option>
                {Object.entries(EXPENSE_CATEGORY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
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
            {(filterEvent || filterCategory || filterStatus || filterMonth) && <Link href="/admin/accounting" className="btn btn-secondary btn-sm">Reset</Link>}
          </form>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand"><Wallet size={22} /></span>
            <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No expenses found</h2>
            <p className="mt-2 text-sm text-muted">Add an expense above. Receipts and missing-receipt flags stay visible in the list.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((expense) => {
              const event = expenseEvent(expense);
              const attachments = expenseAttachments(expense);
              return (
                <article key={expense.id} className={`rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5 ${isExpenseActionNeeded(expense, isAdmin ? "admin" : "staff") ? "needs-action" : ""}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-ice px-2.5 py-0.5 text-xs font-700 uppercase tracking-[0.06em] text-brand">{EXPENSE_CATEGORY_LABELS[expense.category]}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-700 uppercase tracking-[0.06em] ${EXPENSE_STATUS_STYLES[expense.status]}`}>{EXPENSE_STATUS_LABELS[expense.status]}</span>
                        {attachments.length === 0 && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-700 uppercase tracking-[0.06em] text-amber-800">Missing receipt</span>}
                      </div>
                      <h3 className="mt-2 font-display text-xl font-800 uppercase text-navy">{expense.description}</h3>
                      <p className="mt-1 text-xs text-muted">
                        {expense.expense_date} · {event ? `${event.title} · ${event.country}` : `General${expense.country ? ` · ${expense.country}` : ""}`}
                        {expense.vendor ? ` · ${expense.vendor}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-muted">By {expense.created_by_email ?? "Admin"} · {formatDateTime(expense.created_at)}</p>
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
