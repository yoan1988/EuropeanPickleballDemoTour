"use client";

import { useState } from "react";
import { useActionState } from "react";
import { Loader2, Plus } from "lucide-react";
import { createExpense, type ExpenseFormState } from "@/actions/accounting";
import {
  COMPANY_EXPENSE_CATEGORIES,
  DIRECT_EVENT_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
  type ExpenseCategory,
  type ExpenseEventSummary,
  type ExpenseType,
} from "@/lib/accounting";
import AdminAlert from "@/components/admin/AdminAlert";
import CollapsibleCard from "@/components/ui/CollapsibleCard";

const initial: ExpenseFormState = {};
const initialDirectCategory: ExpenseCategory = "local_transport";
const initialCompanyCategory: ExpenseCategory = "company_marketing";

export default function ExpenseForm({
  events,
  isStaff,
  regions,
}: {
  events: ExpenseEventSummary[];
  isStaff: boolean;
  regions: { code: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(createExpense, initial);
  const [expenseType, setExpenseType] = useState<ExpenseType>("direct_event");
  const [category, setCategory] = useState<ExpenseCategory>(initialDirectCategory);
  const categories = expenseType === "company_non_deductible" ? COMPANY_EXPENSE_CATEGORIES : DIRECT_EVENT_CATEGORIES;
  const isCompany = expenseType === "company_non_deductible";
  const needsJustification = category === "accommodation" || category === "other_event";

  return (
    <CollapsibleCard
      title="Add expense"
      description={
        isStaff
          ? "Add only direct event expenses for events you manage. A receipt is required for every expense."
          : "Add a deductible direct event expense or a non-deductible company expense. A receipt is required for every expense."
      }
      icon={Plus}
      openLabel="Open form"
      closeLabel="Close form"
    >
    <form action={action} encType="multipart/form-data" className="space-y-4">
      {state.success && <AdminAlert tone="success">{state.message}</AdminAlert>}
      {state.error && <AdminAlert tone="error">{state.error}</AdminAlert>}
      <div className="grid gap-4 sm:grid-cols-2">
        {!isStaff && (
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="exp-type">Expense type *</label>
            <select
              id="exp-type"
              name="expense_type"
              value={expenseType}
              onChange={(event) => {
                const next = event.target.value as ExpenseType;
                setExpenseType(next);
                setCategory(next === "company_non_deductible" ? initialCompanyCategory : initialDirectCategory);
              }}
              className="admin-input"
            >
              <option value="direct_event">Deductible event cost</option>
              <option value="company_non_deductible">Non-deductible company cost</option>
            </select>
            <p className="mt-1 text-xs text-muted">
              {isCompany
                ? "Company costs never reduce an event payout. Only direct event expenses are deducted before the 50/50 split."
                : "Deductible direct event expenses are deducted from paid event revenue before the 50/50 split."}
            </p>
          </div>
        )}
        {!isCompany && (
          <div className={isStaff ? "sm:col-span-2" : ""}>
            <label className="admin-label" htmlFor="exp-event">Event *</label>
            <select id="exp-event" name="event_id" required defaultValue="" className="admin-input">
              <option value="">{isStaff ? "Select managed event..." : "Select event..."}</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>{event.title} — {event.city}, {event.country}</option>
              ))}
            </select>
          </div>
        )}
        {!isCompany && !isStaff && <input type="hidden" name="country" value="" />}
        {isCompany && (
          <>
            <div>
              <label className="admin-label" htmlFor="exp-country">Country (optional)</label>
              <input id="exp-country" name="country" className="admin-input" placeholder="Used for country exports" />
            </div>
            <div>
              <label className="admin-label" htmlFor="exp-region">Region (optional)</label>
              <select id="exp-region" name="region" defaultValue="" className="admin-input">
                <option value="">All / not region-specific</option>
                {regions.map((item) => (
                  <option key={item.code} value={item.code}>{item.name}</option>
                ))}
              </select>
            </div>
          </>
        )}
        <div>
          <label className="admin-label" htmlFor="exp-category">Category *</label>
          <select
            id="exp-category"
            name="category"
            required
            value={category}
            onChange={(event) => setCategory(event.target.value as ExpenseCategory)}
            className="admin-input"
          >
            {categories.map((value) => (
              <option key={value} value={value}>{EXPENSE_CATEGORY_LABELS[value]}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted">
            {isCompany
              ? "Non-deductible: covered by the company share, never deducted from an event."
              : "Deductible direct event cost, subject to admin approval and receipt."}
          </p>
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
        {needsJustification && (
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="exp-justification">
              {category === "accommodation" ? "Accommodation justification *" : "Admin pre-approval reference *"}
            </label>
            <input
              id="exp-justification"
              name="justification"
              required
              maxLength={1000}
              className="admin-input"
              placeholder={
                category === "accommodation"
                  ? "Why is accommodation necessary for this event?"
                  : "Reference / note of admin pre-approval before this expense"
              }
            />
            <p className="mt-1 text-xs text-muted">
              {category === "accommodation"
                ? "Accommodation requires a justification and a receipt."
                : "Other event expenses must be pre-approved by admin before submission."}
            </p>
          </div>
        )}
        {!needsJustification && <input type="hidden" name="justification" value="" />}
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="exp-description">Description *</label>
          <input id="exp-description" name="description" required maxLength={2000} className="admin-input" placeholder="What was this cost for?" />
        </div>
        <div className="sm:col-span-2">
          <label className="admin-label" htmlFor="exp-receipts">Receipts / justificatifs *</label>
          <input id="exp-receipts" name="receipts" type="file" multiple required accept=".pdf,.jpg,.jpeg,.png,.webp,.csv,.xls,.xlsx" className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy-700" />
          <p className="mt-1 text-xs text-muted">Required. Up to 8 files, max 15 MB total. Expenses cannot be saved without a receipt.</p>
        </div>
      </div>
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
        {pending ? "Saving…" : "Add expense"}
      </button>
    </form>
    </CollapsibleCard>
  );
}
