import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Receipt,
  Send,
  XCircle,
} from "lucide-react";
import {
  markStaffPaymentRequestPaid,
  rejectStaffPaymentRequest,
  createStaffPaymentRequest,
} from "@/actions/staff-payments";
import {
  PAYMENT_REQUEST_STATUS_LABELS,
  PAYMENT_REQUEST_STATUS_STYLES,
  PAYMENT_REQUEST_TYPE_LABELS,
  paymentRequestEvent,
  type StaffPaymentRequestRow,
} from "@/lib/staff-payments";
import type { EventSettlementSummary } from "@/lib/settlements";
import {
  missingCommissionRecipientSettings,
  type InvoiceSettings,
} from "@/lib/invoice-settings";
import { formatDateTime, formatEventDate } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";

function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

function RequestStatusBadge({ status }: { status: StaffPaymentRequestRow["status"] }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] ${PAYMENT_REQUEST_STATUS_STYLES[status]}`}
    >
      {PAYMENT_REQUEST_STATUS_LABELS[status]}
    </span>
  );
}

function RequestDetails({ request }: { request: StaffPaymentRequestRow }) {
  const event = paymentRequestEvent(request);
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-2.5 py-0.5 font-display text-[0.65rem] font-700 uppercase tracking-[0.06em] ${
            request.request_type === "commission"
              ? "bg-brand/10 text-brand-ink"
              : "bg-ice text-navy"
          }`}
        >
          {PAYMENT_REQUEST_TYPE_LABELS[request.request_type]}
        </span>
        <RequestStatusBadge status={request.status} />
      </div>
      <p className="mt-2 font-display text-xl font-800 uppercase leading-tight text-navy">
        {event?.title ?? "Event"}
      </p>
      <p className="mt-1 text-xs text-muted">
        {request.staff_email ?? "Staff"}
        {event ? ` · ${event.city ?? ""}${event.city && event.country ? ", " : ""}${event.country ?? ""}` : ""}
        {event?.start_date ? ` · ${formatEventDate(event.start_date, event.end_date)}` : ""}
      </p>
      <p className="mt-1 text-xs text-muted">Submitted {formatDateTime(request.created_at)}</p>
      <p className="mt-2 font-display text-2xl font-800 text-navy">{formatEuros(request.amount_cents)}</p>
      {request.request_note && (
        <p className="mt-2 rounded-xl bg-ice px-3 py-2 text-xs leading-relaxed text-navy">
          Staff note: {request.request_note}
        </p>
      )}
      {request.request_type === "commission" && (
        <div className="mt-3 rounded-xl border border-line p-3 text-xs text-navy">
          <p className="font-700 uppercase tracking-[0.06em] text-muted">Commission invoice</p>
          <p className="mt-1">
            Invoice number: <strong>{request.invoice_number ?? "—"}</strong>
          </p>
          <p>Invoice date: <strong>{request.invoice_date ?? "—"}</strong></p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {request.invoice_file_name && <span className="text-muted">{request.invoice_file_name}</span>}
            <a
              href={`/api/staff-payment-invoices/${request.id}`}
              className="inline-flex items-center gap-1 font-600 text-brand-ink hover:underline"
            >
              <Download size={13} /> Download invoice
            </a>
          </div>
        </div>
      )}
      {request.request_type === "reimbursement" && (
        <div className="mt-3 rounded-xl border border-line p-3 text-xs">
          <p className="font-700 uppercase tracking-[0.06em] text-muted">
            Reimbursable expenses ({request.expenses?.length ?? request.reimbursement_expense_ids?.length ?? 0})
          </p>
          {request.expenses && request.expenses.length > 0 ? (
            <ul className="mt-2 space-y-1.5">
              {request.expenses.map((expense) => (
                <li key={expense.id} className="flex items-center justify-between gap-3">
                  <Link
                    href={`/admin/accounting/expenses/${expense.id}`}
                    className="min-w-0 font-600 text-brand-ink underline-offset-2 hover:underline"
                  >
                    {expense.description}
                  </Link>
                  <span className="shrink-0 font-600 text-navy">{formatEuros(expense.amount_cents)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-muted">Linked expense details unavailable.</p>
          )}
        </div>
      )}
      {request.status === "paid" && (
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          <p className="font-700">
            Paid {request.paid_date ? `on ${request.paid_date}` : request.paid_at ? formatDateTime(request.paid_at) : ""}
            {request.payment_reference ? ` · Reference ${request.payment_reference}` : ""}
          </p>
          {request.paid_by_email && <p className="mt-1">Marked paid by {request.paid_by_email}</p>}
          {request.admin_note && <p className="mt-1">Admin note: {request.admin_note}</p>}
        </div>
      )}
      {request.status === "rejected" && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
          <p className="font-700">Rejected</p>
          {request.rejection_reason && <p className="mt-1">{request.rejection_reason}</p>}
          {request.admin_note && <p className="mt-1">Admin note: {request.admin_note}</p>}
        </div>
      )}
    </div>
  );
}

function CompanyInvoiceBlock({ settings }: { settings: InvoiceSettings }) {
  const lines = [
    settings.legalName,
    settings.tradingName && settings.tradingName !== settings.legalName ? settings.tradingName : "",
    settings.addressLine1,
    settings.addressLine2,
    [settings.postalCode, settings.city].filter(Boolean).join(" "),
    settings.country,
    settings.vatNumber ? `VAT: ${settings.vatNumber}` : "",
    settings.registrationNumber ? `Reg. no.: ${settings.registrationNumber}` : "",
    settings.contactEmail,
    settings.contactPhone,
    settings.website,
  ].filter(Boolean);
  return (
    <div className="rounded-xl border border-line bg-ice/60 p-3 text-xs leading-relaxed text-navy">
      <p className="flex items-center gap-2 font-700 uppercase tracking-[0.06em] text-muted">
        <Building2 size={14} className="text-brand-ink" /> Invoice addressed to
      </p>
      <p className="mt-2 whitespace-pre-wrap font-600">{lines.join("\n")}</p>
    </div>
  );
}

function StaffRequestSection({
  settlements,
  requests,
  invoiceSettings,
}: {
  settlements: EventSettlementSummary[];
  requests: StaffPaymentRequestRow[];
  invoiceSettings: InvoiceSettings;
}) {
  const missingRecipient = missingCommissionRecipientSettings(invoiceSettings);
  const today = todayString();
  const requestFor = (eventId: string, type: "reimbursement" | "commission", statuses: string[]) =>
    requests.find(
      (request) =>
        request.event_id === eventId &&
        request.request_type === type &&
        statuses.includes(request.status),
    );

  return (
    <div className="mt-4 space-y-4">
      {settlements.length === 0 ? (
        <p className="rounded-xl bg-ice px-4 py-4 text-sm text-muted">
          No events assigned to you as manager yet.
        </p>
      ) : (
        settlements.map((settlement) => {
          const event = settlement.event;
          const pendingReimbursement = requestFor(event.id, "reimbursement", ["pending"]);
          const pendingCommission = requestFor(event.id, "commission", ["pending"]);
          const paidCommission = requestFor(event.id, "commission", ["paid"]);
          const latestRejectedReimbursement = requestFor(event.id, "reimbursement", ["rejected"]);
          const latestRejectedCommission = requestFor(event.id, "commission", ["rejected"]);
          const cancelled = event.status === "cancelled";
          return (
            <article key={event.id} className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-800 uppercase leading-tight text-navy">{event.title}</h3>
                  <p className="mt-1 text-xs text-muted">
                    {formatEventDate(event.start_date, event.end_date)} · {event.city}, {event.country} · Status: {event.status}
                  </p>
                </div>
                <div className="text-right text-xs text-muted">
                  <p>Staff share: <strong className="text-navy">{formatEuros(settlement.staffShareCents)}</strong></p>
                  <p>Reimbursement due: <strong className="text-navy">{formatEuros(settlement.staffReimbursementCents)}</strong></p>
                </div>
              </div>

              <div className="mt-4 grid gap-4 xl:grid-cols-2">
                <div className="rounded-xl border border-line p-4">
                  <h4 className="flex items-center gap-2 font-display text-base font-800 uppercase text-navy">
                    <Receipt size={16} className="text-brand-ink" /> Expense reimbursement
                  </h4>
                  {pendingReimbursement ? (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <p className="flex items-center gap-1.5 font-700">
                        <Clock size={14} /> Reimbursement request pending — {formatEuros(pendingReimbursement.amount_cents)}
                      </p>
                      <p className="mt-1">Submitted {formatDateTime(pendingReimbursement.created_at)}. Admin will pay offline and mark it paid.</p>
                    </div>
                  ) : cancelled ? (
                    <p className="mt-3 text-xs text-muted">Cancelled events are not settled and have no payment due.</p>
                  ) : event.status !== "completed" ? (
                    <p className="mt-3 rounded-xl bg-ice px-3 py-2 text-xs text-muted">
                      Reimbursement can be requested only after admin marks this event completed.
                    </p>
                  ) : settlement.staffReimbursementCents > 0 ? (
                    <>
                      {latestRejectedReimbursement && (
                        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                          Previous request rejected: {latestRejectedReimbursement.rejection_reason ?? "No reason provided."}
                        </p>
                      )}
                      <div className="mt-3 rounded-xl bg-ice/60 p-3 text-xs">
                        <p className="font-700 uppercase tracking-[0.06em] text-muted">Approved staff-paid expenses</p>
                        <ul className="mt-2 space-y-1.5">
                          {settlement.reimbursableExpenses.map((expense) => (
                            <li key={expense.id} className="flex items-start justify-between gap-3">
                              <span className="min-w-0 text-navy">
                                {expense.description}
                                <span className="block text-[0.68rem] text-muted">{expense.expense_date}</span>
                              </span>
                              <span className="shrink-0 font-600 text-navy">{formatEuros(expense.amount_cents)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <form action={createStaffPaymentRequest} className="mt-3 space-y-2">
                        <input type="hidden" name="request_type" value="reimbursement" />
                        <input type="hidden" name="event_id" value={event.id} />
                        <label className="admin-label" htmlFor={`reimburse-note-${event.id}`}>Note for admin (optional)</label>
                        <textarea
                          id={`reimburse-note-${event.id}`}
                          name="request_note"
                          rows={2}
                          maxLength={1000}
                          className="admin-input"
                          placeholder="Payment details or notes..."
                        />
                        <button type="submit" className="btn btn-primary btn-sm">
                          <Send size={14} /> Request reimbursement {formatEuros(settlement.staffReimbursementCents)}
                        </button>
                      </form>
                    </>
                  ) : settlement.reimbursedStaffCents > 0 ? (
                    <p className="mt-3 rounded-xl bg-ice px-3 py-2 text-xs text-muted">
                      {formatEuros(settlement.reimbursedStaffCents)} of approved staff-paid expenses already reimbursed. No outstanding reimbursement.
                    </p>
                  ) : (
                    <p className="mt-3 text-xs text-muted">No approved staff-paid expenses are waiting for reimbursement.</p>
                  )}
                </div>

                <div className="rounded-xl border border-line p-4">
                  <h4 className="flex items-center gap-2 font-display text-base font-800 uppercase text-navy">
                    <FileText size={16} className="text-brand-ink" /> Commission invoice
                  </h4>
                  {pendingCommission ? (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <p className="flex items-center gap-1.5 font-700">
                        <Clock size={14} /> Commission invoice pending — {formatEuros(pendingCommission.amount_cents)}
                      </p>
                      <p className="mt-1">
                        Invoice {pendingCommission.invoice_number} · {pendingCommission.invoice_date}. Admin will pay offline and mark it paid.
                      </p>
                      <a
                        href={`/api/staff-payment-invoices/${pendingCommission.id}`}
                        className="mt-2 inline-flex items-center gap-1 font-600 text-brand-ink hover:underline"
                      >
                        <Download size={13} /> Download submitted invoice
                      </a>
                    </div>
                  ) : paidCommission ? (
                    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                      <p className="font-700">Commission paid — {formatEuros(paidCommission.amount_cents)}</p>
                      <p className="mt-1">
                        Invoice {paidCommission.invoice_number}
                        {paidCommission.paid_date ? ` · Paid ${paidCommission.paid_date}` : ""}
                        {paidCommission.payment_reference ? ` · Reference ${paidCommission.payment_reference}` : ""}
                      </p>
                    </div>
                  ) : cancelled ? (
                    <p className="mt-3 text-xs text-muted">Cancelled events have no staff commission.</p>
                  ) : event.status !== "completed" ? (
                    <p className="mt-3 rounded-xl bg-ice px-3 py-2 text-xs text-muted">
                      Commission can be requested after the event is completed and settlement is ready.
                    </p>
                  ) : settlement.ready && settlement.staffShareCents > 0 ? (
                    <>
                      {latestRejectedCommission && (
                        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                          Previous invoice rejected: {latestRejectedCommission.rejection_reason ?? "No reason provided."}
                        </p>
                      )}
                      {missingRecipient.length > 0 ? (
                        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                          Admin must complete company invoicing details before a commission invoice can be requested: {missingRecipient.join(", ")}.
                        </p>
                      ) : (
                        <>
                          <div className="mt-3">
                            <CompanyInvoiceBlock settings={invoiceSettings} />
                          </div>
                          <form action={createStaffPaymentRequest} encType="multipart/form-data" className="mt-3 space-y-2">
                            <input type="hidden" name="request_type" value="commission" />
                            <input type="hidden" name="event_id" value={event.id} />
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <label className="admin-label" htmlFor={`invoice-number-${event.id}`}>Invoice number *</label>
                                <input
                                  id={`invoice-number-${event.id}`}
                                  name="invoice_number"
                                  required
                                  maxLength={120}
                                  className="admin-input"
                                  placeholder="INV-2026-001"
                                />
                              </div>
                              <div>
                                <label className="admin-label" htmlFor={`invoice-date-${event.id}`}>Invoice date *</label>
                                <input
                                  id={`invoice-date-${event.id}`}
                                  name="invoice_date"
                                  type="date"
                                  required
                                  defaultValue={today}
                                  className="admin-input"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="admin-label" htmlFor={`invoice-amount-${event.id}`}>Invoice amount (must match calculated commission) *</label>
                              <input
                                id={`invoice-amount-${event.id}`}
                                name="amount"
                                readOnly
                                value={(settlement.staffShareCents / 100).toFixed(2)}
                                className="admin-input bg-ice"
                              />
                            </div>
                            <div>
                              <label className="admin-label" htmlFor={`invoice-file-${event.id}`}>Invoice file (PDF, JPG or PNG, max 10 MB) *</label>
                              <input
                                id={`invoice-file-${event.id}`}
                                name="invoice_file"
                                type="file"
                                required
                                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                                className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy-700"
                              />
                            </div>
                            <div>
                              <label className="admin-label" htmlFor={`commission-note-${event.id}`}>Note for admin (optional)</label>
                              <textarea
                                id={`commission-note-${event.id}`}
                                name="request_note"
                                rows={2}
                                maxLength={1000}
                                className="admin-input"
                                placeholder="Anything the admin should know about this invoice..."
                              />
                            </div>
                            <p className="text-xs text-muted">
                              Event: {event.title} · Staff: {event.manager_staff_id ? "You" : "Assigned manager"} · Commission: {formatEuros(settlement.staffShareCents)}. Make sure the invoice is addressed to the company details above and matches this amount.
                            </p>
                            <button type="submit" className="btn btn-primary btn-sm">
                              <Send size={14} /> Submit commission invoice
                            </button>
                          </form>
                        </>
                      )}
                    </>
                  ) : settlement.ready && settlement.staffShareCents <= 0 ? (
                    <p className="mt-3 text-xs text-muted">No commission is due for this event.</p>
                  ) : (
                    <div className="mt-3 rounded-xl bg-ice px-3 py-2 text-xs text-muted">
                      <p>Available once the event settlement is ready.</p>
                      {settlement.readinessReasons.length > 0 && (
                        <p className="mt-1 text-amber-800">{settlement.readinessReasons.join(" ")}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}

export default function StaffPaymentsPanel({
  role,
  staffId,
  settlements,
  requests,
  invoiceSettings,
}: {
  role: "admin" | "staff";
  staffId?: string;
  settlements: EventSettlementSummary[];
  requests: StaffPaymentRequestRow[];
  invoiceSettings: InvoiceSettings;
}) {
  if (role === "staff") {
    const myRequests = staffId ? requests.filter((request) => request.staff_id === staffId) : [];
    const pendingCount = myRequests.filter((request) => request.status === "pending").length;
    return (
      <section id="payments" className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand-ink">Your payments</p>
            <h2 className="mt-1 font-display text-xl font-800 uppercase text-navy">Request a payment</h2>
            <p className="mt-1 max-w-3xl text-sm text-muted">
              Request reimbursement for approved expenses you paid after admin marks the event completed. Request commission with your invoice once the event is completed and settlement is ready. Admin pays offline and marks the request paid; the event settlement is finalized automatically when all due requests are paid.
            </p>
          </div>
          {pendingCount > 0 && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-700 text-amber-800">
              {pendingCount} pending
            </span>
          )}
        </div>

        <StaffRequestSection settlements={settlements} requests={myRequests} invoiceSettings={invoiceSettings} />

        <div className="mt-6 border-t border-line pt-5">
          <h3 className="font-display text-xl font-800 uppercase text-navy">Payment request history</h3>
          {myRequests.length === 0 ? (
            <p className="mt-3 rounded-xl bg-ice px-4 py-4 text-sm text-muted">No payment requests yet.</p>
          ) : (
            <div className="mt-3 space-y-3">
              {myRequests.map((request) => (
                <article key={request.id} className="rounded-xl border border-line bg-white p-4 shadow-soft">
                  <RequestDetails request={request} />
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  const sortedRequests = [...requests].sort((a, b) => {
    const aPending = a.status === "pending" ? 0 : 1;
    const bPending = b.status === "pending" ? 0 : 1;
    if (aPending !== bPending) return aPending - bPending;
    return b.created_at.localeCompare(a.created_at);
  });
  const pending = sortedRequests.filter((request) => request.status === "pending");
  const pendingTotal = pending.reduce((sum, request) => sum + request.amount_cents, 0);
  const today = todayString();

  return (
    <section id="staff-payment-requests" className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand-ink">Staff payouts</p>
          <h2 className="mt-1 font-display text-xl font-800 uppercase text-navy">Staff payment requests</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted">
            Reimbursement requests unlock after an event is completed. Commission requests require a staff invoice addressed to the company once settlement is ready. Pay offline, record the reference and mark the request paid. Event settlements are finalized automatically when all due requests are paid.
          </p>
        </div>
        <div className="text-right text-xs text-muted">
          <p className="font-700 uppercase tracking-[0.06em]">Pending</p>
          <p className="mt-1 font-display text-2xl font-800 text-navy">{pending.length}</p>
          <p>{formatEuros(pendingTotal)} to pay</p>
        </div>
      </div>

      {sortedRequests.length === 0 ? (
        <p className="mt-4 rounded-xl bg-ice px-4 py-4 text-sm text-muted">No staff payment requests yet.</p>
      ) : (
        <div className="mt-4 space-y-4">
          {sortedRequests.map((request) => (
            <article
              key={request.id}
              className={`rounded-2xl border p-4 shadow-soft sm:p-5 ${
                request.status === "pending" ? "border-amber-200 bg-amber-50/30 needs-action" : "border-line bg-white"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <RequestDetails request={request} />
                {request.status === "pending" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-700 text-amber-800">
                    <Clock size={13} /> Action needed
                  </span>
                )}
              </div>
              {request.status === "pending" && (
                <div className="mt-4 grid gap-4 border-t border-line pt-4 lg:grid-cols-2">
                  <form action={markStaffPaymentRequestPaid} className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                    <input type="hidden" name="request_id" value={request.id} />
                    <p className="flex items-center gap-2 font-display text-sm font-800 uppercase text-navy">
                      <CheckCircle2 size={15} className="text-emerald-700" /> Mark paid (offline)
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="admin-label" htmlFor={`paid-date-${request.id}`}>Payment date *</label>
                        <input id={`paid-date-${request.id}`} name="paid_date" type="date" required defaultValue={today} className="admin-input" />
                      </div>
                      <div>
                        <label className="admin-label" htmlFor={`paid-ref-${request.id}`}>Payment reference *</label>
                        <input id={`paid-ref-${request.id}`} name="payment_reference" required maxLength={200} className="admin-input" placeholder="Bank transfer / reference" />
                      </div>
                    </div>
                    <div className="mt-3">
                      <label className="admin-label" htmlFor={`paid-note-${request.id}`}>Admin note (optional)</label>
                      <input id={`paid-note-${request.id}`} name="admin_note" maxLength={1000} className="admin-input" placeholder="Internal payment note" />
                    </div>
                    <button type="submit" className="btn btn-primary btn-sm mt-3">
                      <CheckCircle2 size={14} /> Mark request paid
                    </button>
                  </form>
                  <form action={rejectStaffPaymentRequest} className="rounded-xl border border-red-200 bg-red-50/40 p-3">
                    <input type="hidden" name="request_id" value={request.id} />
                    <p className="flex items-center gap-2 font-display text-sm font-800 uppercase text-navy">
                      <XCircle size={15} className="text-red-700" /> Reject request
                    </p>
                    <div className="mt-3">
                      <label className="admin-label" htmlFor={`reject-reason-${request.id}`}>Reason for staff *</label>
                      <textarea id={`reject-reason-${request.id}`} name="rejection_reason" rows={3} required maxLength={1000} className="admin-input" placeholder="Explain why this request is rejected..." />
                    </div>
                    <div className="mt-3">
                      <label className="admin-label" htmlFor={`reject-note-${request.id}`}>Admin note (optional)</label>
                      <input id={`reject-note-${request.id}`} name="admin_note" maxLength={1000} className="admin-input" placeholder="Internal note" />
                    </div>
                    <button type="submit" className="btn btn-secondary btn-sm mt-3 text-red-700">
                      <XCircle size={14} /> Reject request
                    </button>
                  </form>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
