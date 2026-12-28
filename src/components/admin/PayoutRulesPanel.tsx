import Link from "next/link";
import { BookOpen } from "lucide-react";

export default function PayoutRulesPanel({ guideHref = "/admin/how-it-works" }: { guideHref?: string }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 text-sm leading-relaxed text-navy sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand-ink">Accounting rules</p>
          <h2 className="mt-1 font-display text-2xl font-800 uppercase text-navy">How event payouts work</h2>
        </div>
        <Link href={guideHref} className="btn btn-secondary btn-sm">
          <BookOpen size={15} /> Full how-it-works guide
        </Link>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-line bg-white p-4">
          <p className="font-display text-sm font-800 uppercase text-navy">1. Paid revenue only</p>
          <p className="mt-1 text-muted">Event revenue = brand participation fees marked <strong>paid</strong>. Unpaid quotes and requested invoices are not included.</p>
        </div>
        <div className="rounded-xl border border-line bg-white p-4">
          <p className="font-display text-sm font-800 uppercase text-navy">2. Approved budget &amp; clearance</p>
          <p className="mt-1 text-muted">Each event has one approved direct-expense budget. Admin can financially clear it only when paid fees cover the budget, all brand invoices are paid and a staff manager is assigned.</p>
        </div>
        <div className="rounded-xl border border-line bg-white p-4">
          <p className="font-display text-sm font-800 uppercase text-navy">3. Hard cap, 50/50 split + reimbursement</p>
          <p className="mt-1 text-muted">Direct expenses need financial clearance and can never exceed the approved budget or paid revenue. Net pool is split 50/50; approved staff-paid expenses within budget are reimbursed separately. After completion, staff request reimbursement and commission in Accounting; admin pays offline and marks requests paid.</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">
        No loss events: if paid brand fees do not cover the approved budget, the event cannot be cleared or run — add paid brand revenue, reduce the budget, postpone or cancel. Cancelled events refund paid brand fees with a refund document. The company does not absorb event losses.
      </p>
    </section>
  );
}
