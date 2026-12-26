import Link from "next/link";
import { BookOpen } from "lucide-react";

export default function PayoutRulesPanel() {
  return (
    <section className="rounded-2xl border border-brand/25 bg-brand/5 p-5 text-sm leading-relaxed text-navy sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand">Accounting rules</p>
          <h2 className="mt-1 font-display text-2xl font-800 uppercase text-navy">How event payouts work</h2>
        </div>
        <Link href="/admin/how-it-works" className="btn btn-secondary btn-sm">
          <BookOpen size={15} /> Full how-it-works guide
        </Link>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-line bg-white p-4">
          <p className="font-display text-sm font-800 uppercase text-navy">1. Paid revenue only</p>
          <p className="mt-1 text-muted">Event revenue = brand participation fees marked <strong>paid</strong>. Unpaid quotes and requested invoices are not included.</p>
        </div>
        <div className="rounded-xl border border-line bg-white p-4">
          <p className="font-display text-sm font-800 uppercase text-navy">2. Deduct deductible costs</p>
          <p className="mt-1 text-muted">Only <strong>approved deductible direct event expenses</strong> reduce the event pool. Pending, rejected or company non-deductible costs are never deducted.</p>
        </div>
        <div className="rounded-xl border border-line bg-white p-4">
          <p className="font-display text-sm font-800 uppercase text-navy">3. 50/50 split + reimbursement</p>
          <p className="mt-1 text-muted">Net pool = paid revenue − approved direct expenses. Company gets 50%, event manager gets 50%. Staff-paid approved direct expenses are reimbursed separately on top of their share.</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">
        Negative net pool: staff share is €0 and the company absorbs the loss; approved staff-paid expenses are still reimbursed.
        A settlement needs a completed event, all brand invoices paid, all direct expenses reviewed and an assigned staff manager.
      </p>
    </section>
  );
}
