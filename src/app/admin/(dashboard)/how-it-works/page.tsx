import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  COMPANY_EXPENSE_CATEGORIES,
  DIRECT_EVENT_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
} from "@/lib/accounting";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "How it works — Staff guide",
  robots: { index: false, follow: false },
};

const RESPONSIBILITIES = [
  "Research tournaments, clubs and pickleball communities.",
  "Identify suitable events with enough players and visibility.",
  "Contact organizers and club managers.",
  "Negotiate and secure participation.",
  "Coordinate dates, locations and logistics.",
  "Receive, prepare and manage demo paddles.",
  "Personally organize and manage the demo event.",
  "Report results and prepare future events.",
];

export default async function AdminHowItWorksPage() {
  await requireStaffContext();
  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">Staff guide</p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">How it works</h1>
        <p className="mt-3 text-base leading-relaxed text-muted">
          Your territory, your events, your payout. Clear rules for event expenses and how the
          50/50 event settlement is calculated.
        </p>
      </div>

      <section className="rounded-2xl border border-brand/25 bg-brand/5 p-5 sm:p-6">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">Your mission</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          You are responsible for developing the Pickleball Demo Tour in your territory. You must:
        </p>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {RESPONSIBILITIES.map((item, index) => (
            <div key={item} className="flex items-start gap-3 rounded-xl border border-line bg-white p-4 text-sm text-navy">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand font-display text-xs font-800 text-white">
                {index + 1}
              </span>
              <span className="leading-relaxed">{item}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">How your payout works</h2>
        <div className="mt-4 space-y-2 rounded-xl bg-ice p-4 text-sm leading-relaxed text-navy">
          <p><strong>1. Event revenue</strong> = brand participation fees marked <strong>paid</strong> only.</p>
          <p><strong>2. Deduct first</strong> approved deductible direct event expenses.</p>
          <p><strong>3. Net event pool</strong> = paid brand fees − approved deductible direct event expenses.</p>
          <p><strong>4. Split 50/50</strong> between the company and the local staff member (event manager).</p>
          <p><strong>5. Expense reimbursement</strong> = approved direct expenses paid by staff are reimbursed separately, on top of the staff 50% share.</p>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="font-700">Worked example</p>
            <p className="mt-2 leading-relaxed">
              Paid brand fees: <strong>€1,000</strong><br />
              Approved direct expenses: <strong>€200</strong> (€150 paid by staff, €50 paid by company)<br />
              Net event pool: <strong>€800</strong><br />
              Company share 50%: <strong>€400</strong><br />
              Staff share 50%: <strong>€400</strong><br />
              Staff expense reimbursement: <strong>€150</strong><br />
              <strong>Total paid to staff: €550</strong>
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
            <p className="font-700">Important rules</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-4">
              <li>Only <strong>approved</strong> deductible direct event expenses are deducted; pending or rejected expenses are not.</li>
              <li>Non-deductible company expenses never reduce the event pool.</li>
              <li>If expenses exceed paid revenue, the staff share is €0; the company absorbs the loss (approved staff expenses are still reimbursed).</li>
              <li>The staff share belongs to the staff member assigned as <strong>event manager</strong>. An event without an assigned manager cannot be settled.</li>
              <li>An event is settled after it is completed, all brand invoices are paid and no direct expenses are waiting for review.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">What counts as event expenses?</h2>
        <p className="mt-1 text-sm text-muted">Rules are applied both in your expenses form and in the admin accounting review.</p>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div>
            <p className="flex items-center gap-2 font-display text-lg font-800 uppercase text-emerald-700">
              <CheckCircle2 size={18} /> Deductible direct event expenses
            </p>
            <ul className="mt-3 space-y-2">
              {DIRECT_EVENT_CATEGORIES.map((category) => (
                <li key={category} className="rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-3 text-sm text-navy">
                  <strong>{EXPENSE_CATEGORY_LABELS[category]}</strong>
                  {category === "accommodation" && <span className="block text-xs text-muted">Allowed when necessary; requires justification with receipt.</span>}
                  {category === "other_event" && <span className="block text-xs text-muted">Requires admin pre-approval reference; admin confirms pre-approval at review.</span>}
                  {category === "food" && <span className="block text-xs text-muted">Event meal cost; receipt required like any other direct expense.</span>}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="flex items-center gap-2 font-display text-lg font-800 uppercase text-red-700">
              <XCircle size={18} /> Not deductible — covered by company share
            </p>
            <ul className="mt-3 space-y-2">
              {COMPANY_EXPENSE_CATEGORIES.map((category) => (
                <li key={category} className="rounded-xl border border-red-200 bg-red-50/50 px-4 py-3 text-sm text-navy">
                  <strong>{EXPENSE_CATEGORY_LABELS[category]}</strong>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              These costs never reduce your event pool or your staff share.
            </p>
          </div>
        </div>
        <div className="mt-5 rounded-xl bg-ice p-4 text-sm leading-relaxed text-navy">
          <p className="font-700">Receipts and justification</p>
          <p className="mt-1 text-muted">
            Every approved expense needs a receipt attached (or the missing-receipt reason until the receipt is uploaded).
            Accommodation requires a justification explaining why it was necessary. “Other pre-approved event expense”
            requires the admin pre-approval reference before submission and admin confirmation during review.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">Settlement checklist</h2>
        <ol className="mt-4 grid gap-3 text-sm leading-relaxed text-navy sm:grid-cols-2">
          <li className="rounded-xl bg-ice p-4"><strong>1. Event completed</strong><br /><span className="text-muted">Status is marked completed by admin.</span></li>
          <li className="rounded-xl bg-ice p-4"><strong>2. All brand invoices paid</strong><br /><span className="text-muted">Only paid participation fees count in the event revenue.</span></li>
          <li className="rounded-xl bg-ice p-4"><strong>3. Expenses reviewed</strong><br /><span className="text-muted">No direct expenses left pending; approved ones are deducted.</span></li>
          <li className="rounded-xl bg-ice p-4"><strong>4. Manager assigned</strong><br /><span className="text-muted">The event has a staff manager who receives the staff share.</span></li>
        </ol>
        <div className="mt-5">
          <Link href="/admin/accounting" className="btn btn-primary btn-sm">
            Open Accounting <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </div>
  );
}
