"use client";

import { useActionState } from "react";
import { Loader2, Plus } from "lucide-react";
import { createExpense, type ExpenseFormState } from "@/actions/accounting";
import { EXPENSE_CATEGORY_LABELS, type ExpenseCategory, type ExpenseEventSummary } from "@/lib/accounting";
import AdminAlert from "@/components/admin/AdminAlert";

const initial: ExpenseFormState = {};

export default function ExpenseForm({
  events,
  isStaff,
}: {
  events: ExpenseEventSummary[];
  isStaff: boolean;
}) {
  const [state, action, pending] = useActionState(createExpense, initial);
  const categories = Object.entries(EXPENSE_CATEGORY_LABELS) as [ExpenseCategory, string][];
  return (
    <form action={action} encType="multipart/form-data" className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      {state.success && <AdminAlert tone="success">{state.message}</AdminAlert>}
      {state.error && <AdminAlert tone="error">{state.error}</AdminAlert>}
      <div>
        <h2 className="font-display text-xl font-800 uppercase text-navy">Add expense</h2>
        <p className="mt-1 text-sm text-muted">
          {isStaff
            ? "Add costs for events you manage. Attach the receipt/justificatif; if missing, explain why."
            : "Add event expenses or general business spending. Attach receipts or flag a missing receipt."}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className={isStaff ? "sm:col-span-2" : ""}>
          <label className="admin-label" htmlFor="exp-event">Event {isStaff ? "*" : "(optional)"}</label>
          <select id="exp-event" name="event_id" required={isStaff} defaultValue="" className="admin-input">
            <option value="">{isStaff ? "Select managed event..." : "General / non-event spending"}</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>{event.title} — {event.city}, {event.country}</option>
            ))}
          </select>
        </div>
        {!isStaff && (
          <div>
            <label className="admin-label" htmlFor="exp-country">Country (optional for general spending)</label>
            <input id="exp-country" name="country" className="admin-input" placeholder="Used for country exports" />
          </div>
        )}
        <div>
          <label className="admin-label" htmlFor="exp-category">Category *</label>
          <select id="exp-category" name="category" required defaultValue="travel" className="admin-input">
            {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div>
          <label className="admin-label" htmlFor="exp-date">Expense date *</label>
          <input id="exp-date" name="expense_date" type="date" required className="admin-input" />
        </div>
        <div>
          <label className="admin-label" htmlFor="exp-amount">Amount (EUR) *</label>
          <input id="exp-amount" name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" required className="admin-input" />
        </div>
        <div>
          <label className="admin-label" htmlFor="exp-vendor">Vendor / payee</label>
          <input id="exp-vendor" name="vendor" className="admin-input" />
        </div>
        <div>
          <label className="admin-label" htmlFor="exp-payment">Payment method</label>
          <input id="exp-payment" name="payment_method" className="admin-input" placeholder="Card, cash, bank transfer..." />
        </div>
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="exp-description">Description *</label>
          <input id="exp-description" name="description" required maxLength={2000} className="admin-input" placeholder="What was this cost for?" />
        </div>
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="exp-receipts">Receipts / justificatifs</label>
          <input id="exp-receipts" name="receipts" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.csv,.xls,.xlsx" className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy-700" />
          <p className="mt-1 text-xs text-muted">Up to 8 files, max 15 MB total.</p>
        </div>
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="exp-missing">Missing receipt reason (if no receipt yet)</label>
          <input id="exp-missing" name="missing_receipt_reason" maxLength={500} className="admin-input" placeholder="e.g. Paper receipt to be collected after event" />
        </div>
      </div>
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
        {pending ? "Saving…" : "Add expense"}
      </button>
    </form>
  );
}
