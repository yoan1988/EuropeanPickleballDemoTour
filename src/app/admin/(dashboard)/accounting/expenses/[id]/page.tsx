import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Download, Trash2, XCircle } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_STATUS_LABELS,
  EXPENSE_STATUS_STYLES,
  EXPENSE_TYPE_LABELS,
  COMPANY_EXPENSE_CATEGORIES,
  DIRECT_EVENT_CATEGORIES,
  expenseAttachments,
  expenseEvent,
  getScopedExpense,
} from "@/lib/accounting";
import {
  addExpenseReceipts,
  approveExpense,
  deleteExpense,
  rejectExpense,
  updateExpense,
} from "@/actions/accounting";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import AdminAlert from "@/components/admin/AdminAlert";
import { formatDateTime } from "@/lib/format";
import { isExpenseActionNeeded } from "@/lib/action-highlight";
import { getRegions } from "@/lib/regions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Expense", robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  receipt_required: "Upload a receipt before approving this expense.",
  receipt_upload: "Could not store the receipt. Check type and size.",
  locked: "This expense is locked after admin approval/rejection.",
  invalid: "Check the expense fields and amount.",
  save: "Could not save the expense.",
  justification_required: "Accommodation requires a justification before approval.",
  preapproval_required: "Confirm admin pre-approval before approving an Other event expense.",
  event_not_cleared: "This event is not financially cleared yet. Approve only after admin clears the event budget.",
  event_cancelled: "This event is cancelled. Direct expenses cannot be approved.",
  event_settled: "This event settlement is already paid. Expenses cannot be added, edited or approved after final settlement.",
  revenue_cap: "Approval blocked: this expense would exceed paid event revenue.",
  budget_cap: "Approval blocked: this expense would exceed the approved event budget.",
  commission_locked: "Commission has already been requested for this event. Direct expenses are locked.",
};

export default async function AdminExpenseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireStaffContext();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [expense, regions] = await Promise.all([getScopedExpense(context, id), getRegions()]);
  if (!expense) notFound();
  const event = expenseEvent(expense);
  const attachments = expenseAttachments(expense);
  const isAdmin = context.role === "admin";
  const needsAction = isExpenseActionNeeded(expense, isAdmin ? "admin" : "staff");
  const locked =
    ["approved", "reimbursed"].includes(expense.status) ||
    (!isAdmin &&
      (expense.status === "rejected" || expense.created_by_staff_id !== context.staff?.id));
  const pick = (key: string) => {
    const value = query[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  const error = pick("error");

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/accounting" className="inline-flex items-center gap-1.5 text-sm font-600 text-muted hover:text-brand-ink">
          <ArrowLeft size={16} /> Back to accounting
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">Expense</p>
            <h1 className="mt-1 font-display text-3xl font-800 uppercase text-navy">{expense.description}</h1>
            <p className="mt-2 text-xs text-muted">
              {expense.expense_date} · {event ? `${event.title} · ${event.country}` : "General / non-event"}
              {" · "}By {expense.created_by_email ?? "Admin"} · {formatDateTime(expense.created_at)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-700 uppercase tracking-[0.06em] ${expense.expense_type === "company_non_deductible" ? "bg-slate-100 text-slate-600" : "bg-emerald-100 text-emerald-700"}`}>
              {EXPENSE_TYPE_LABELS[expense.expense_type] ?? expense.expense_type}
            </span>
            <span className={`rounded-full px-3 py-1 text-xs font-700 uppercase tracking-[0.06em] ${EXPENSE_STATUS_STYLES[expense.status]}`}>
              {EXPENSE_STATUS_LABELS[expense.status]}
            </span>
          </div>
        </div>
      </div>

      {pick("saved") && <AdminAlert tone="success">Expense saved.</AdminAlert>}
      {pick("receipt_added") && <AdminAlert tone="success">Receipt added.</AdminAlert>}
      {pick("updated") && <AdminAlert tone="success">Expense status updated.</AdminAlert>}
      {error && <AdminAlert tone="error">{ERRORS[error] ?? error}</AdminAlert>}

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <section className={`rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6 ${needsAction ? "needs-action" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Amount</p>
                <p className="mt-1 font-display text-3xl font-800 text-navy">EUR {(expense.amount_cents / 100).toFixed(2)}</p>
              </div>
              <div className="text-right text-xs text-muted">
                <p>Category: <strong className="text-navy">{EXPENSE_CATEGORY_LABELS[expense.category]}</strong></p>
                {expense.vendor && <p>Vendor: <strong className="text-navy">{expense.vendor}</strong></p>}
                {expense.payment_method && <p>Payment: <strong className="text-navy">{expense.payment_method}</strong></p>}
                <p>Paid by: <strong className="text-navy">{expense.created_by_staff_id ? "Staff (reimbursable)" : "Company"}</strong></p>
              </div>
            </div>
            {expense.expense_type === "company_non_deductible" ? (
              <p className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-700">
                Non-deductible company cost — never deducted from event revenue or staff payout.
              </p>
            ) : (
              <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                Deductible direct event expense — deducted from paid event revenue before the 50/50 split.
              </p>
            )}
            {expense.justification && (
              <p className="mt-3 rounded-xl bg-ice px-3 py-2 text-xs text-navy">
                {expense.category === "other_event" ? "Pre-approval reference: " : "Justification: "}
                {expense.justification}
              </p>
            )}
            {isAdmin && expense.approved_at && (
              <p className="mt-2 text-xs text-muted">Reviewed by {expense.approved_by_email ?? "Admin"} · {formatDateTime(expense.approved_at)}</p>
            )}
            {expense.reimbursed_at && <p className="mt-1 text-xs text-muted">Reimbursed {formatDateTime(expense.reimbursed_at)}</p>}
            {expense.status === "rejected" && (expense as { rejection_reason?: string | null }).rejection_reason && (
              <p className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                Rejection reason: {(expense as { rejection_reason?: string | null }).rejection_reason}
              </p>
            )}

            {!locked && (
              <form action={updateExpense} className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
                <input type="hidden" name="expense_id" value={expense.id} />
                <div>
                  <label className="admin-label" htmlFor="edit-exp-category">Category *</label>
                  <select id="edit-exp-category" name="category" defaultValue={expense.category} className="admin-input">
                    {(expense.expense_type === "company_non_deductible"
                      ? COMPANY_EXPENSE_CATEGORIES
                      : DIRECT_EVENT_CATEGORIES
                    ).map((value) => (
                      <option key={value} value={value}>{EXPENSE_CATEGORY_LABELS[value]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="admin-label" htmlFor="edit-exp-date">Expense date *</label>
                  <input id="edit-exp-date" name="expense_date" type="date" required defaultValue={expense.expense_date} className="admin-input" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="edit-exp-amount">Amount (EUR) *</label>
                  <input id="edit-exp-amount" name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" required defaultValue={(expense.amount_cents / 100).toFixed(2)} className="admin-input" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="edit-exp-vendor">Vendor / payee</label>
                  <input id="edit-exp-vendor" name="vendor" defaultValue={expense.vendor ?? ""} className="admin-input" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="edit-exp-payment">Payment method</label>
                  <input id="edit-exp-payment" name="payment_method" defaultValue={expense.payment_method ?? ""} className="admin-input" />
                </div>
                {isAdmin && !expense.event_id && (
                  <>
                    <div>
                      <label className="admin-label" htmlFor="edit-exp-country">Country</label>
                      <input id="edit-exp-country" name="country" defaultValue={expense.country ?? ""} className="admin-input" />
                    </div>
                    <div>
                      <label className="admin-label" htmlFor="edit-exp-region">Region</label>
                      <select id="edit-exp-region" name="region" defaultValue={expense.region ?? ""} className="admin-input">
                        <option value="">All / not region-specific</option>
                        {regions.map((item) => (
                          <option key={item.code} value={item.code}>{item.name}</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
                <div className="sm:col-span-2">
                  <label className="admin-label" htmlFor="edit-exp-desc">Description *</label>
                  <input id="edit-exp-desc" name="description" required maxLength={2000} defaultValue={expense.description} className="admin-input" />
                </div>
                <div className="sm:col-span-2">
                  <label className="admin-label" htmlFor="edit-exp-justification">Justification / pre-approval reference</label>
                  <input id="edit-exp-justification" name="justification" maxLength={1000} defaultValue={expense.justification ?? ""} className="admin-input" placeholder="Required for accommodation and Other pre-approved event expense" />
                </div>
                <div className="sm:col-span-2">
                  <button type="submit" className="btn btn-primary btn-sm">Save changes</button>
                </div>
              </form>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Receipts ({attachments.length})</h2>
            {attachments.length === 0 ? (
              <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">No receipt attached yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
                {attachments.map((attachment) => (
                  <li key={attachment.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                    <div className="min-w-0">
                      <p className="break-all font-600 text-navy">{attachment.filename}</p>
                      <p className="text-xs text-muted">
                        {attachment.content_type || "File"}{attachment.size_bytes ? ` · ${(attachment.size_bytes / 1024).toFixed(0)} KB` : ""} · {attachment.uploaded_by_email ?? "Admin"}
                      </p>
                    </div>
                    <a href={`/api/expense-attachments/${attachment.id}`} className="btn btn-secondary btn-sm"><Download size={14} /> Download</a>
                  </li>
                ))}
              </ul>
            )}
            {!locked && (
              <form action={addExpenseReceipts} encType="multipart/form-data" className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <input type="hidden" name="expense_id" value={expense.id} />
                <div>
                  <label className="admin-label" htmlFor="add-receipts">Add receipts / justificatifs</label>
                  <input id="add-receipts" name="receipts" type="file" multiple required accept=".pdf,.jpg,.jpeg,.png,.webp,.csv,.xls,.xlsx" className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy-700" />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">Upload receipts</button>
              </form>
            )}
          </section>
        </div>

        <div className="space-y-6 xl:col-span-4">
          {isAdmin && (
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <h2 className="font-display text-xl font-800 uppercase text-navy">Admin review</h2>
              <div className="mt-4 flex flex-col gap-2">
                {(expense.status === "recorded" || expense.status === "submitted") && (
                  <form action={approveExpense} className="space-y-2">
                    <input type="hidden" name="expense_id" value={expense.id} />
                    {expense.category === "other_event" && (
                      <label className="flex items-start gap-2 text-xs leading-relaxed text-muted">
                        <input type="checkbox" name="pre_approved" value="yes" className="mt-0.5 h-4 w-4 accent-[#52b1e8]" />
                        <span>I confirm this other event expense was pre-approved by admin.</span>
                      </label>
                    )}
                    <button type="submit" className="btn btn-primary btn-sm w-full justify-center"><CheckCircle2 size={15} /> Approve expense</button>
                  </form>
                )}
                {(expense.status === "recorded" || expense.status === "submitted") && (
                  <form action={rejectExpense} className="space-y-2">
                    <input type="hidden" name="expense_id" value={expense.id} />
                    <textarea
                      name="rejection_reason"
                      rows={2}
                      maxLength={1000}
                      className="admin-input"
                      placeholder="Reason for staff (optional)"
                    />
                    <button type="submit" className="btn btn-secondary btn-sm w-full justify-center"><XCircle size={15} /> Reject expense</button>
                  </form>
                )}
                {!["approved", "reimbursed"].includes(expense.status) && (
                <form action={deleteExpense}>
                  <input type="hidden" name="expense_id" value={expense.id} />
                  <ConfirmSubmitButton message="Delete this expense and its receipts? This cannot be undone." ariaLabel="Delete expense" className="btn btn-secondary btn-sm w-full justify-center text-red-600">
                    <Trash2 size={14} /> Delete expense
                  </ConfirmSubmitButton>
                </form>
                )}
              </div>
              <p className="mt-3 text-xs text-muted">A receipt is mandatory for every expense. Approval requires a receipt. Accommodation needs a justification; Other event expenses need admin pre-approval. Staff-paid approved expenses are reimbursed when staff submits a reimbursement request in Accounting after the event is completed, and admin marks it paid.</p>
            </section>
          )}
          {!isAdmin && !locked && expense.status !== "approved" && expense.status !== "reimbursed" && (
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <h2 className="font-display text-xl font-800 uppercase text-navy">Manage expense</h2>
              <form action={deleteExpense} className="mt-4">
                <input type="hidden" name="expense_id" value={expense.id} />
                <ConfirmSubmitButton message="Delete this expense and its receipts? This cannot be undone." ariaLabel="Delete expense" className="btn btn-secondary btn-sm w-full justify-center text-red-600">
                  <Trash2 size={14} /> Delete expense
                </ConfirmSubmitButton>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
