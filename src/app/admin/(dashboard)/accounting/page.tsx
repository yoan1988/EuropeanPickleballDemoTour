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
import StaffPaymentsPanel from "@/components/admin/StaffPaymentsPanel";
import { brandPaymentLabel, brandPaymentStyle, getEventBrandPayments } from "@/lib/event-payments";
import { formatDateTime } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";
import { getRegions } from "@/lib/regions";
import { expenseFiltersToQuery, filterExpenses, parseExpenseFilters } from "@/lib/accounting-filters";
import { isExpenseActionNeeded } from "@/lib/action-highlight";
import { getEventSettlements } from "@/lib/settlements";
import { getStaffPaymentRequests } from "@/lib/staff-payments";
import { getInvoiceSettings } from "@/lib/invoice-settings";
import { markSettlementReady } from "@/actions/settlements";
import { markEventFinanciallyCleared } from "@/actions/refunds";
import { getFinanceReport } from "@/lib/finance-reports";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Accounting", robots: { index: false, follow: false } };

const SETTLEMENT_STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  ready: "bg-blue-100 text-blue-800",
  paid: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-slate-100 text-slate-600",
};
const SETTLEMENT_STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  ready: "Ready for payout",
  paid: "Paid",
  cancelled: "Cancelled",
};

const PAYMENT_ERRORS: Record<string, string> = {
  staff_only: "Only staff accounts can submit payment requests.",
  event: "Selected event was not found.",
  not_manager: "You can only request payment for events you manage.",
  not_completed: "This event must be marked completed before a reimbursement or commission request can be submitted.",
  not_ready: "This event is not ready for settlement yet. Check the readiness reasons in the event settlement table.",
  existing_pending: "There is already a pending reimbursement request for this event.",
  existing_commission: "A commission invoice is already pending or paid for this event.",
  no_expenses: "There are no approved staff-paid expenses waiting for reimbursement.",
  no_commission: "No commission is due for this event.",
  no_invoice_settings: "Admin must complete the company invoicing details in Settings → Invoicing before a commission invoice can be submitted.",
  invoice_number: "Enter a valid invoice number.",
  invoice_date: "Enter a valid invoice date.",
  invoice_amount: "The invoice amount must match the calculated commission.",
  invoice_file: "Upload a valid invoice file (PDF, JPG or PNG, max 10 MB).",
  event_paid: "This event settlement is already paid.",
  request: "Payment request was not found.",
  reference: "Enter the offline payment reference.",
  paid_date: "Enter a valid payment date.",
  note: "Note is too long.",
  invalid: "This payment request can no longer be updated.",
  event_cancelled: "This event is cancelled and cannot be paid.",
  commission_changed: "The commission amount changed. Reject this invoice and ask staff to submit a new request.",
  rejection: "Enter a rejection reason for staff.",
  mismatch: "The linked expenses or commission no longer match this request. Reject it or ask staff to resubmit.",
  save: "Could not update the payment request. Please try again.",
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
  const rawTab = pick("tab");
  const tab: "expenses" | "settlements" | "payments" | "reports" =
    rawTab === "settlements" || rawTab === "payments" || (rawTab === "reports" && isAdmin)
      ? rawTab
      : "expenses";
  const [expenses, eventsForForm, settlements, regions, paymentRequests, invoiceSettings] = await Promise.all([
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
    getRegions(),
    getStaffPaymentRequests(isAdmin ? undefined : { staffId: context.staff?.id }),
    getInvoiceSettings(),
  ]);

  const paymentsByEvent = await getEventBrandPayments(eventsForForm.map((event) => event.id));
  const eventPaymentRows = eventsForForm.flatMap((event) =>
    (paymentsByEvent.get(event.id) ?? []).map((payment) => ({ event, payment })),
  );

  const filters = parseExpenseFilters(params);
  const filterEvent = filters.event;
  const filterType = filters.type;
  const filterCategory = filters.category;
  const filterStatus = filters.status;
  const filterRegion = filters.region;
  const filterCountry = filters.country;
  const filterMonth = filters.month;
  const filtered = filterExpenses(expenses, filters);
  const EXPENSE_PAGE_SIZE = 20;
  const requestedPage = Math.max(1, Number(pick("page")) || 1);
  const expensePages = Math.max(1, Math.ceil(filtered.length / EXPENSE_PAGE_SIZE));
  const expensePage = Math.min(requestedPage, expensePages);
  const pageExpenses = filtered.slice((expensePage - 1) * EXPENSE_PAGE_SIZE, expensePage * EXPENSE_PAGE_SIZE);
  const report = tab === "reports" ? await getFinanceReport() : null;
  const visibleSettlements = filterEvent
    ? settlements.filter((item) => item.event.id === filterEvent)
    : settlements;
  const visibleEventPaymentRows = filterEvent
    ? eventPaymentRows.filter(({ event }) => event.id === filterEvent)
    : eventPaymentRows;
  const exportQuery = expenseFiltersToQuery(filters);
  const exportHref = `/admin/accounting/export${exportQuery ? `?${exportQuery}` : ""}`;

  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount_cents, 0);
  const missingReceipts = expenses.filter((item) => expenseAttachments(item).length === 0);
  const missingTotal = missingReceipts.reduce((sum, item) => sum + item.amount_cents, 0);
  const pendingReview = expenses.filter((item) => item.status === "submitted" || item.status === "recorded");
  const approvedTotal = expenses
    .filter((item) => item.status === "approved" || item.status === "reimbursed")
    .reduce((sum, item) => sum + item.amount_cents, 0);

  const eventById = new Map<string, ExpenseEventSummary>(eventsForForm.map((event) => [event.id, event]));
  const countryOptions = Array.from(
    new Set(
      [
        ...Array.from(eventById.values()).map((event) => event.country),
        ...expenses.map((expense) => expenseEvent(expense)?.country ?? expense.country ?? ""),
      ].filter(Boolean),
    ),
  ).sort();
  const regionNames = Object.fromEntries(regions.map((region) => [region.code, region.name]));
  const regionOptions = Array.from(
    new Set(
      [
        ...eventsForForm.map((event) => event.region).filter((value): value is string => Boolean(value)),
        ...expenses.map((expense) => expenseEvent(expense)?.region ?? expense.region).filter((value): value is string => Boolean(value)),
      ],
    ),
  ).sort(
    (a, b) =>
      (regions.find((region) => region.code === a)?.sort_order ?? 99) -
      (regions.find((region) => region.code === b)?.sort_order ?? 99),
  );
  const hasActiveFilters = Boolean(filterEvent || filterType || filterCategory || filterStatus || filterRegion || filterCountry || filterMonth);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">Operations</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Accounting</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
            Event expenses, receipts, payout calculation, staff payment requests and filtered ZIP exports. {isAdmin ? "Only admin can approve expenses, clear events, pay staff requests and export ZIP archives." : "You see expenses, settlements and payment requests for events you manage."}
          </p>
        </div>
      </div>

      {pick("created") && <AdminAlert tone="success">Expense recorded.</AdminAlert>}
      {pick("deleted") && <AdminAlert tone="success">Expense deleted.</AdminAlert>}
      {pick("updated") && <AdminAlert tone="success">Expense updated.</AdminAlert>}
      {pick("settlement_ready") && <AdminAlert tone="success">Settlement marked ready for payout. Staff can now submit due payment requests.</AdminAlert>}
      {pick("payment_requested") && (
        <AdminAlert tone="success">
          {pick("payment_requested") === "commission"
            ? "Commission invoice submitted to admin for payment."
            : "Reimbursement request submitted to admin for payment."}
        </AdminAlert>
      )}
      {pick("payment_paid") && <AdminAlert tone="success">Payment request marked paid. Linked expenses were updated and the event settlement was checked for final payment.</AdminAlert>}
      {pick("payment_rejected") && <AdminAlert tone="success">Payment request rejected and the staff member was notified.</AdminAlert>}
      {pick("payment_error") && <AdminAlert tone="error">{PAYMENT_ERRORS[pick("payment_error")] ?? "Could not process the payment request. Please try again."}</AdminAlert>}
      {pick("cleared") && <AdminAlert tone="success">Event marked financially cleared. Direct expenses can now be submitted and approved within the approved budget.</AdminAlert>}
      {pick("settlement_error") && (
        <AdminAlert tone="error">
          {pick("settlement_error") === "not_ready"
            ? "This event is not ready for settlement yet. Check the readiness reasons in the table."
            : pick("settlement_error") === "not_clearable"
              ? "This event cannot be financially cleared yet. Check the clearance requirements in the table."
              : "Could not update the settlement. Please try again."}
        </AdminAlert>
      )}
      {pick("error") && <AdminAlert tone="error">{pick("error")}</AdminAlert>}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["expenses", "Expenses", expenses.length],
            ["settlements", "Settlements", settlements.length],
            ["payments", "Payments", paymentRequests.length],
            ...(isAdmin ? ([["reports", "Reports", report ? report.regions.length : 0]] as const) : []),
          ] as const
        ).map(([value, label, count]) => (
          <Link
            key={value}
            href={`/admin/accounting?tab=${value}`}
            className={`rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] ${
              tab === value ? "bg-navy text-white" : "bg-white text-navy shadow-soft hover:bg-ice"
            }`}
          >
            {label} ({count})
          </Link>
        ))}
      </div>

      {tab === "reports" && report && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-800 uppercase text-navy">Finance report</h2>
              <p className="mt-1 text-sm text-muted">
                Net revenue after refunds and credit notes, approved expenses, staff payouts and company position. Excludes open/unpaid invoices.
              </p>
            </div>
            <Link href="/admin/accounting/reports/export" className="btn btn-navy btn-sm" download>
              <Download size={14} /> Export report CSV
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Net revenue", report.totals.netRevenueCents, `${report.totals.paidInvoiceCount} paid invoice(s) · gross ${formatEuros(report.totals.grossPaidCents)}`],
              ["Refunds / credit notes", report.totals.refundedCents, "Reduces gross paid revenue"],
              ["Approved direct expenses", report.totals.directApprovedCents, `${formatEuros(report.totals.directPendingCents)} pending`],
              ["Company expenses", report.totals.companyExpensesCents, `${formatEuros(report.totals.pendingExpensesCents)} pending`],
              ["Staff payouts paid", report.totals.staffPaidCents, `Commission ${formatEuros(report.totals.staffCommissionPaidCents)} · reimbursements ${formatEuros(report.totals.staffReimbursementPaidCents)}`],
              ["Staff payouts pending", report.totals.staffPendingCents, "Pending or approved payment requests"],
              ["Net company position", report.totals.netCompanyCents, "Net revenue − direct expenses − staff payouts − company expenses"],
            ].map(([label, amount, note]) => (
              <div key={label as string} className="rounded-2xl border border-line bg-white p-4 shadow-soft">
                <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">{label as string}</p>
                <p className="mt-2 font-display text-3xl font-800 text-navy">{formatEuros(amount as number)}</p>
                <p className="mt-1 text-xs text-muted">{note as string}</p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <h3 className="font-display text-lg font-800 uppercase text-navy">By region</h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                  <tr><th className="py-2 pr-3">Region</th><th className="py-2 pr-3 text-right">Net revenue</th><th className="py-2 pr-3 text-right">Approved direct</th><th className="py-2 pr-3 text-right">Pending direct</th><th className="py-2 pr-3 text-right">Company expenses</th><th className="py-2 pr-3 text-right">Staff paid</th><th className="py-2 text-right">Net company</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {report.regions.length === 0 ? (
                    <tr><td colSpan={7} className="py-4 text-center text-muted">No financial activity yet.</td></tr>
                  ) : report.regions.map((row) => (
                    <tr key={row.region}>
                      <td className="py-2.5 pr-3 font-600 text-navy">{regionNames[row.region] ?? row.region}</td>
                      <td className="py-2.5 pr-3 text-right text-navy">{formatEuros(row.netRevenueCents)}</td>
                      <td className="py-2.5 pr-3 text-right text-navy">{formatEuros(row.directApprovedCents)}</td>
                      <td className="py-2.5 pr-3 text-right text-amber-800">{formatEuros(row.directPendingCents)}</td>
                      <td className="py-2.5 pr-3 text-right text-navy">{formatEuros(row.companyExpensesCents)}</td>
                      <td className="py-2.5 pr-3 text-right text-navy">{formatEuros(row.staffPaidCents)}</td>
                      <td className={`py-2.5 text-right font-700 ${row.netCompanyCents < 0 ? "text-red-700" : "text-navy"}`}>{formatEuros(row.netCompanyCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <h3 className="font-display text-lg font-800 uppercase text-navy">By month</h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                  <tr><th className="py-2 pr-3">Month</th><th className="py-2 pr-3 text-right">Net revenue</th><th className="py-2 pr-3 text-right">Direct expenses</th><th className="py-2 pr-3 text-right">Company expenses</th><th className="py-2 pr-3 text-right">Staff paid</th><th className="py-2 text-right">Net company</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {report.months.length === 0 ? (
                    <tr><td colSpan={6} className="py-4 text-center text-muted">No monthly activity yet.</td></tr>
                  ) : report.months.map((row) => (
                    <tr key={row.month}>
                      <td className="py-2.5 pr-3 font-600 text-navy">{row.month}</td>
                      <td className="py-2.5 pr-3 text-right text-navy">{formatEuros(row.netRevenueCents)}</td>
                      <td className="py-2.5 pr-3 text-right text-navy">{formatEuros(row.directExpensesCents)}</td>
                      <td className="py-2.5 pr-3 text-right text-navy">{formatEuros(row.companyExpensesCents)}</td>
                      <td className="py-2.5 pr-3 text-right text-navy">{formatEuros(row.staffPaidCents)}</td>
                      <td className={`py-2.5 text-right font-700 ${row.netCompanyCents < 0 ? "text-red-700" : "text-navy"}`}>{formatEuros(row.netCompanyCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {tab === "settlements" && (
      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-800 uppercase text-navy">Event settlement</h2>
            <p className="mt-1 max-w-3xl text-sm text-muted">
              Paid brand fees − approved deductible direct expenses = net event pool. Remaining pool is split 50/50 between company and event manager. Staff payouts are requested after the event is completed and finalized automatically when all due requests are paid.
            </p>
          </div>
          <form method="get" className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="tab" value="settlements" />
            <div>
              <label className="admin-label" htmlFor="settlement-filter-event">Event</label>
              <select id="settlement-filter-event" name="event" defaultValue={filterEvent} className="admin-input h-9">
                <option value="">All events</option>
                {settlements.map((item) => (
                  <option key={item.event.id} value={item.event.id}>{item.event.title}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-secondary btn-sm">Filter</button>
            {filterEvent && <Link href="/admin/accounting?tab=settlements" className="btn btn-secondary btn-sm">Reset</Link>}
          </form>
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
                  <th className="py-2 pr-3 text-right">Reimburse due</th>
                  <th className="py-2 pr-3 text-right">Staff total</th>
                  <th className="py-2">Status / action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visibleSettlements.map((item) => {
                  const status = item.event.status === "cancelled" ? "cancelled" : item.storedStatus === "paid" ? "paid" : item.computedStatus;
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
                        <p className="mt-0.5 text-xs text-muted">
                          Budget {formatEuros(item.budgetCents)} · Financial {item.financialStatus}
                        </p>
                        {!paid && item.financialStatus !== "cleared" && item.clearanceReasons.length > 0 && (
                          <p className="mt-1 text-xs text-amber-800">Clearance: {item.clearanceReasons.join(" ")}</p>
                        )}
                        {!paid && item.financialStatus === "cleared" && item.readinessReasons.length > 0 && (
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
                        {isAdmin && item.clearanceReady && item.financialStatus !== "cleared" && item.event.status === "upcoming" && (
                          <form action={markEventFinanciallyCleared} className="mt-2">
                            <input type="hidden" name="event_id" value={item.event.id} />
                            <input type="hidden" name="return" value="accounting" />
                            <button type="submit" className="btn btn-primary btn-sm">Mark financially cleared</button>
                          </form>
                        )}
                        {isAdmin && !paid && item.financialStatus === "cleared" && item.ready && item.storedStatus === "pending" && (
                          <form action={markSettlementReady} className="mt-2">
                            <input type="hidden" name="event_id" value={item.event.id} />
                            <button type="submit" className="btn btn-secondary btn-sm">Mark ready</button>
                          </form>
                        )}
                        {isAdmin && !paid && item.ready && item.storedStatus === "ready" && (
                          <p className="mt-2 text-xs text-muted">Payable via staff payment requests below; settlement finalizes automatically when all due requests are paid.</p>
                        )}
                        {isAdmin && !item.managerStaffId && (
                          <Link href={`/admin/events/${item.event.id}`} className="mt-2 inline-block text-xs font-600 text-brand-ink underline">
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
      )}

      {tab === "payments" && (
        <StaffPaymentsPanel
          role={isAdmin ? "admin" : "staff"}
          staffId={context.staff?.id}
          settlements={settlements}
          requests={paymentRequests}
          invoiceSettings={invoiceSettings}
        />
      )}

      {tab === "settlements" && visibleEventPaymentRows.length > 0 && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-xl font-800 uppercase text-navy">Brand payments for {isAdmin ? "events" : "your events"}</h2>
          <p className="mt-1 text-sm text-muted">Only Paid brand invoices count in event revenue. Open invoices are shown for follow-up but are not included in payout.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr><th className="py-2 pr-3">Event</th><th className="py-2 pr-3">Brand</th><th className="py-2 pr-3">Payment</th><th className="py-2">Invoice / quote</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visibleEventPaymentRows.map(({ event, payment }) => (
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

      {tab === "expenses" && (
      <>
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
          {missingReceipts.length} legacy expense(s) have no receipt attached. Upload a receipt before approval
        </AdminAlert>
      )}

      <ExpenseForm
        events={eventsForForm.filter((event) => (event.financial_status ?? "pending") === "cleared" && event.status !== "cancelled")}
        isStaff={!isAdmin}
        regions={regions.map((region) => ({ code: region.code, name: region.name }))}
      />

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Expenses ({filtered.length})</h2>
            {isAdmin && (
              <Link href={exportHref} className="btn btn-navy btn-sm" download>
                <Download size={14} /> Export ZIP ({filtered.length})
              </Link>
            )}
          </div>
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
              <label className="admin-label" htmlFor="acc-filter-region">Region</label>
              <select id="acc-filter-region" name="region" defaultValue={filterRegion} className="admin-input h-9">
                <option value="">All regions</option>
                {regionOptions.map((code) => (
                  <option key={code} value={code}>{regionNames[code] ?? code}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label" htmlFor="acc-filter-country">Country</label>
              <select id="acc-filter-country" name="country" defaultValue={filterCountry} className="admin-input h-9">
                <option value="">All countries</option>
                {countryOptions.map((country) => <option key={country} value={country}>{country}</option>)}
              </select>
            </div>
            <div>
              <label className="admin-label" htmlFor="acc-filter-month">Month</label>
              <input id="acc-filter-month" name="month" type="month" defaultValue={filterMonth} className="admin-input h-9" />
            </div>
            <button type="submit" className="btn btn-secondary btn-sm">Filter</button>
            {hasActiveFilters && <Link href="/admin/accounting?tab=expenses" className="btn btn-secondary btn-sm">Reset</Link>}
          </form>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand-ink"><Wallet size={22} /></span>
            <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No expenses found</h2>
            <p className="mt-2 text-sm text-muted">Add an expense above. Receipts and policy classification stay visible in the list.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pageExpenses.map((expense) => {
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
                        {attachments.length === 0 && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-700 uppercase tracking-[0.06em] text-amber-800">Receipt required</span>}
                      </div>
                      <h3 className="mt-2 font-display text-xl font-800 uppercase text-navy">{expense.description}</h3>
                      <p className="mt-1 text-xs text-muted">
                        {EXPENSE_CATEGORY_LABELS[expense.category] ?? expense.category} · {expense.expense_date} · {event ? `${event.title} · ${event.country}` : `Company${expense.country ? ` · ${expense.country}` : ""}${expense.region ? ` · ${regionNames[expense.region] ?? expense.region}` : ""}`}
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
                </article>
              );
            })}
          </div>
        )}
      </section>
      {filtered.length > EXPENSE_PAGE_SIZE && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: expensePages }, (_, index) => index + 1).map((number) => {
            const query = new URLSearchParams(exportQuery);
            query.set("tab", "expenses");
            if (number > 1) query.set("page", String(number));
            return (
              <Link
                key={number}
                href={`/admin/accounting?${query.toString()}`}
                className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-600 ${
                  number === expensePage ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"
                }`}
              >
                {number}
              </Link>
            );
          })}
        </div>
      )}
      </>
      )}
    </div>
  );
}
