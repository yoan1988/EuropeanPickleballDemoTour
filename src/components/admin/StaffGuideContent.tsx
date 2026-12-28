import { CheckCircle2, XCircle } from "lucide-react";
import {
  COMPANY_EXPENSE_CATEGORIES,
  DIRECT_EVENT_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
} from "@/lib/accounting";

const RESPONSIBILITIES = [
  ["Find events", "Research tournaments, clubs and pickleball communities."],
  ["Identify opportunities", "Find suitable events with enough players and visibility."],
  ["Contact organizers", "Reach out to tournament organizers and club managers."],
  ["Secure participation", "Negotiate and confirm the Demo Tour's presence."],
  ["Coordinate logistics", "Organize dates, locations, transport and event requirements."],
  ["Manage demo paddles", "Receive, prepare and organize the paddles for testing."],
  ["Run the event", "Personally organize and manage the Demo Tour on-site."],
  ["Report results", "Submit event information and prepare future events."],
];

export default function StaffGuideContent() {
  return (
    <div className="space-y-6 text-navy">
      <section className="rounded-2xl border border-line bg-white p-6">
        <p className="font-display text-sm font-700 uppercase tracking-[0.14em] text-brand-ink">Staff Guide</p>
        <h2 className="mt-1 font-display text-3xl font-800 uppercase leading-tight text-navy">How it works</h2>
        <p className="mt-3 font-display text-lg font-700 text-navy">Your territory. Your events. Your earnings.</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          You develop the Pickleball Demo Tour in your territory, organize events and earn 50% of the remaining event revenue after approved direct expenses.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          This guide explains your responsibilities, which expenses are covered and exactly how your payout is calculated. Use <strong className="text-navy">Events</strong> in your workspace to see your assigned events and submit a complete new event proposal for admin approval.
        </p>
      </section>

      <section className="rounded-2xl border border-line bg-white p-6">
        <h3 className="font-display text-2xl font-800 uppercase text-navy">1. Your mission</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          You are responsible for developing and managing the Pickleball Demo Tour in your assigned territory.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {RESPONSIBILITIES.map(([title, text], index) => (
            <div key={title} className="rounded-xl border border-line bg-white p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand font-display text-xs font-800 text-white">
                  {index + 1}
                </span>
                <p className="font-display text-base font-800 uppercase text-navy">{title}</p>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-6">
        <h3 className="font-display text-2xl font-800 uppercase text-navy">2. How your payout works</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Every event follows the same 50/50 settlement model, regardless of region or event type.
        </p>
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-line p-4 text-sm leading-relaxed">
            <p className="font-700">Step 1 – Event revenue</p>
            <p className="mt-1 text-muted">Only brand participation fees marked as <strong className="text-navy">paid</strong> count as event revenue.</p>
          </div>
          <div className="rounded-xl border border-line p-4 text-sm leading-relaxed">
            <p className="font-700">Step 2 – Deduct direct event expenses</p>
            <p className="mt-1 text-muted">Approved deductible expenses directly related to organizing and running the event are deducted from the revenue. Approved expenses can never exceed paid revenue or the approved event budget.</p>
          </div>
          <div className="rounded-xl border border-line p-4 text-sm leading-relaxed">
            <p className="font-700">Step 3 – Calculate the net event pool</p>
            <p className="mt-1 text-muted">Paid brand fees − Approved direct event expenses = Net event pool. The net pool can never be negative for a cleared event.</p>
          </div>
          <div className="rounded-xl border border-line p-4 text-sm leading-relaxed">
            <p className="font-700">Step 4 – Split the net event pool</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
              <li><strong className="text-navy">50% goes to the company.</strong></li>
              <li><strong className="text-navy">50% goes to the assigned event manager.</strong></li>
            </ul>
          </div>
          <div className="rounded-xl border border-line p-4 text-sm leading-relaxed">
            <p className="font-700">Step 5 – Reimburse staff expenses</p>
            <p className="mt-1 text-muted">If you paid approved event expenses yourself, those expenses are reimbursed separately, on top of your 50% share. Only approved expenses within the approved budget and paid revenue are reimbursable. Reimbursement can be requested in Accounting only after admin marks the event <strong className="text-navy">completed</strong>.</p>
          </div>
          <div className="rounded-xl border border-line p-4 text-sm leading-relaxed">
            <p className="font-700">Step 6 – Request your payment</p>
            <p className="mt-1 text-muted">After the event is completed and settlement is ready, request your commission in Accounting and upload an invoice addressed to the company for the exact commission amount. Admin pays offline and marks each request paid with a payment reference. The event settlement is finalized automatically once all due staff requests are paid.</p>
          </div>
        </div>

        <div className="mt-5">
          <h4 className="font-display text-lg font-800 uppercase text-navy">Example: How your payout is calculated</h4>
          <div className="mt-3 overflow-hidden rounded-xl border border-line">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-white font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr><th className="px-4 py-2.5">Item</th><th className="px-4 py-2.5 text-right">Amount</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[
                  ["Paid brand fees", "€1,000"],
                  ["Tournament booth / space fee", "€100"],
                  ["Local transportation", "€60"],
                  ["Demo paddle transport", "€40"],
                  ["Total direct expenses", "€200"],
                  ["Net event pool", "€800"],
                  ["Company share (50%)", "€400"],
                  ["Staff share (50%)", "€400"],
                ].map(([label, value], index) => (
                  <tr key={label} className={index >= 4 ? "font-700" : ""}>
                    <td className="px-4 py-2.5">{label}</td>
                    <td className="px-4 py-2.5 text-right">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 rounded-xl border border-line p-4 text-sm leading-relaxed">
            <p>In this example:</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
              <li>You paid €150 in approved expenses.</li>
              <li>The company paid €50 in approved expenses.</li>
              <li>Your €150 expense reimbursement is added to your €400 staff share.</li>
            </ul>
            <p className="mt-2 font-700">Your total payout: €550 (€400 share + €150 reimbursement).</p>
            <p className="mt-1 text-muted">Your actual earnings from the event are €400. The additional €150 simply reimburses money you already spent.</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-6">
        <h3 className="font-display text-2xl font-800 uppercase text-navy">3. What counts as event expenses?</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Only approved, direct expenses necessary to organize and run a specific event can be deducted from its revenue. The same rules apply to Tournament and Club Demo events.
        </p>
        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          <div>
            <p className="flex items-center gap-2 font-display text-lg font-800 uppercase text-navy">
              <CheckCircle2 size={18} className="text-brand-ink" /> Deductible direct event expenses
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {DIRECT_EVENT_CATEGORIES.map((category) => (
                <li key={category} className="rounded-xl border border-line p-3">
                  <strong>{EXPENSE_CATEGORY_LABELS[category]}</strong>
                  {category === "accommodation" && <span className="mt-1 block text-xs text-muted">Allowed when necessary, with a justification and receipt.</span>}
                  {category === "other_event" && <span className="mt-1 block text-xs text-muted">Requires prior admin approval and an approval reference.</span>}
                  {category === "food" && <span className="mt-1 block text-xs text-muted">Reasonable meal expenses directly related to event travel or operations, with a receipt.</span>}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="flex items-center gap-2 font-display text-lg font-800 uppercase text-navy">
              <XCircle size={18} className="text-muted" /> Not deductible — covered by company share
            </p>
            <p className="mt-2 text-xs text-muted">General business expenses must never reduce the net event pool.</p>
            <ul className="mt-3 space-y-2 text-sm">
              {COMPANY_EXPENSE_CATEGORIES.map((category) => (
                <li key={category} className="rounded-xl border border-line p-3">
                  <strong>{EXPENSE_CATEGORY_LABELS[category]}</strong>
                </li>
              ))}
              <li className="rounded-xl border border-line p-3 font-600">Other general operating expenses</li>
            </ul>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-line p-4 text-sm leading-relaxed">
          <p className="font-700">Receipts and expense approval</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
            <li>Every expense must be submitted with a receipt. An expense cannot be saved without a receipt.</li>
            <li>Accommodation requires a justification explaining why it was necessary.</li>
            <li>Other expenses require prior admin approval and an approval reference.</li>
            <li>Pending or rejected expenses are not deducted from the event pool.</li>
            <li>Direct expenses can be submitted and approved only after the event is financially cleared, and never beyond the approved budget or paid event revenue.</li>
          </ul>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-6">
        <h3 className="font-display text-2xl font-800 uppercase text-navy">4. Important settlement rules</h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
          <li><strong className="text-navy">Same 50/50 split worldwide:</strong> All regions and event types follow the same model.</li>
          <li><strong className="text-navy">Only paid revenue counts:</strong> Unpaid brand invoices are excluded until payment is received.</li>
          <li><strong className="text-navy">Approved event budget:</strong> Each event has one approved direct-expense budget. The event can be financially cleared only when paid brand fees cover that budget and all brand invoices are paid.</li>
          <li><strong className="text-navy">Hard expense cap:</strong> Approved direct expenses can never exceed paid brand fees or the approved event budget. No direct expenses are approved before financial clearance.</li>
          <li><strong className="text-navy">No loss events:</strong> An event that would run at a loss must not be confirmed or run. If paid revenue does not cover the approved budget, add paid brand revenue, reduce the budget, postpone or cancel the event. The company does not absorb event losses.</li>
          <li><strong className="text-navy">Only approved expenses count:</strong> Pending or rejected expenses cannot reduce the event pool.</li>
          <li><strong className="text-navy">Expenses are reimbursed separately:</strong> Approved expenses paid personally by staff within the approved budget are reimbursed on top of their 50% share.</li>
          <li><strong className="text-navy">Reimbursement requests:</strong> Staff can request reimbursement in Accounting only after the event is marked completed. The request covers approved staff-paid expenses not yet reimbursed.</li>
          <li><strong className="text-navy">Commission invoices:</strong> Staff request commission only when the event is completed and settlement is ready. The invoice must be addressed to the company details shown in Accounting and match the calculated commission amount.</li>
          <li><strong className="text-navy">Offline payment:</strong> Admin pays staff requests offline, records the payment date and reference and marks the request paid. A rejected request can be corrected and resubmitted.</li>
          <li><strong className="text-navy">One assigned event manager:</strong> The 50% staff share belongs to the staff member officially assigned to manage the event. An event cannot be settled without an assigned manager.</li>
          <li><strong className="text-navy">Cancelled events:</strong> All brand participation fees paid for a cancelled event are refunded manually. A refund document is created in admin and in the brand’s Billing page, and the brand is notified by email. Cancelled events are never settled and have no staff share.</li>
          <li><strong className="text-navy">Final settlement:</strong> An event is settled only when it is completed, financially cleared, all brand invoices are paid, all submitted direct expenses are reviewed, the net event pool is not negative, and all due staff payment requests are paid.</li>
        </ul>
      </section>

      <section className="rounded-2xl border border-line bg-white p-6">
        <h3 className="font-display text-2xl font-800 uppercase text-navy">5. Settlement checklist</h3>
        <p className="mt-2 text-sm text-muted">An event is ready for final settlement when all conditions are met:</p>
        <ol className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          {[
            ["Approved budget", "Admin sets the direct-expense budget for the event."],
            ["Budget covered", "Paid brand fees cover the approved budget, with no open brand invoices."],
            ["Financial clearance", "Admin marks the event financially cleared before expenses are approved."],
            ["Event completed", "Admin marks the event as completed after it takes place."],
            ["Expenses reviewed", "All submitted direct expenses are approved or rejected, with no pending expenses and no approved expense above budget or paid revenue."],
            ["Manager assigned", "The responsible staff member is officially assigned as event manager."],
            ["Staff payment requests", "Staff request reimbursement and commission in Accounting once eligible. Admin pays offline and marks requests paid; the settlement finalizes automatically when all due requests are paid."],
          ].map(([title, text], index) => (
            <li key={title} className="rounded-xl border border-line p-4">
              <p className="font-700"><span className="mr-2 text-brand-ink">{index + 1}.</span>{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          Once these conditions are met, the final event pool is calculated and the 50/50 distribution is applied.
        </p>
      </section>
    </div>
  );
}
