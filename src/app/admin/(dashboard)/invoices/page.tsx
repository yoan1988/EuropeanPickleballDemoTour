import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  FileText,
  Receipt,
  Upload,
} from "lucide-react";
import InvoicePaidCheckbox from "@/components/admin/InvoicePaidCheckbox";
import { uploadInvoicePdf } from "@/actions/invoices";
import { getAllInvoices } from "@/lib/brand-portal";
import { getInvoiceSignedUrl } from "@/lib/invoices";
import { formatDateTime, formatEventDate } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";
import type { BrandInvoice } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Invoices",
  robots: { index: false, follow: false },
};

const STATUS_META = {
  requested: {
    label: "Invoice requested",
    className: "bg-amber-100 text-amber-800",
  },
  sent: { label: "PDF uploaded", className: "bg-blue-100 text-blue-800" },
  paid: { label: "Paid", className: "bg-emerald-100 text-emerald-700" },
} as const;

const STATUS_ORDER: Record<BrandInvoice["status"], number> = {
  requested: 0,
  sent: 1,
  paid: 2,
};

export default async function AdminInvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ uploaded?: string; paid?: string; error?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const invoices = await getAllInvoices();
  const sorted = [...invoices].sort((a, b) => {
    const statusDiff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    if (statusDiff !== 0) return statusDiff;
    return b.created_at.localeCompare(a.created_at);
  });
  const signedUrls = await Promise.all(
    sorted.map((invoice) => getInvoiceSignedUrl(invoice.invoice_pdf_path)),
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">
          Billing operations
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          Invoices
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          Brand invoice requests appear here. Upload the PDF invoice for the
          brand, then tick <strong>Paid</strong> once payment is confirmed.
          Event participation is updated automatically.
        </p>
      </div>

      {params.uploaded && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Invoice PDF uploaded and available to the brand.
        </div>
      )}
      {params.paid && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Payment confirmed. Participation marked as paid.
        </div>
      )}
      {params.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          {params.error}
        </div>
      )}

      {sorted.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
            <Receipt size={24} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
            No invoice requests yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            When a brand requests an invoice for selected events or the
            All-Events Pass, it will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sorted.map((invoice, index) => {
            const brand = Array.isArray(invoice.brands)
              ? invoice.brands[0]
              : invoice.brands;
            const event = Array.isArray(invoice.events)
              ? invoice.events[0]
              : invoice.events;
            const meta = STATUS_META[invoice.status];
            const pdfUrl = signedUrls[index];
            return (
              <article
                key={invoice.id}
                className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-brand/10 px-2.5 py-1 font-display text-xs font-700 uppercase tracking-[0.06em] text-brand">
                        {invoice.invoice_type === "all_events"
                          ? "All-Events Pass"
                          : "Single event"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${meta.className}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl font-800 uppercase text-navy">
                      {brand?.name ?? "Brand"}
                    </h2>
                    <p className="mt-1 text-sm font-600 text-navy">
                      {invoice.title}
                    </p>
                    {event && (
                      <p className="mt-0.5 text-sm text-muted">
                        {event.title} - {formatEventDate(event.start_date)} -{" "}
                        {event.city}, {event.country}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted">
                      Requested {formatDateTime(invoice.created_at)}
                      {invoice.paid_at
                        ? ` - paid ${formatDateTime(invoice.paid_at)}`
                        : ""}
                      {invoice.invoice_type === "all_events" &&
                      invoice.coverage_start &&
                      invoice.coverage_end
                        ? ` - coverage ${invoice.coverage_start} to ${invoice.coverage_end}`
                        : ""}
                    </p>
                    {brand?.contact_email && (
                      <p className="mt-1 text-sm">
                        <a
                          href={`mailto:${brand.contact_email}`}
                          className="font-600 text-brand underline underline-offset-2"
                        >
                          {brand.contact_email}
                        </a>
                      </p>
                    )}
                  </div>
                  <p className="font-display text-3xl font-800 text-navy">
                    {formatEuros(invoice.amount_cents)}
                  </p>
                </div>

                <div className="mt-5 grid gap-4 border-t border-line pt-4 lg:grid-cols-2">
                  <div>
                    {pdfUrl ? (
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <Download size={15} />
                        View / download PDF invoice
                      </a>
                    ) : (
                      <p className="flex items-center gap-2 text-sm text-muted">
                        <FileText size={16} />
                        No PDF invoice uploaded yet.
                      </p>
                    )}
                    <form
                      action={uploadInvoicePdf}
                      className="mt-3 flex flex-wrap items-center gap-2"
                    >
                      <input type="hidden" name="invoice_id" value={invoice.id} />
                      <input
                        type="file"
                        name="invoice_pdf"
                        accept="application/pdf"
                        required
                        className="block max-w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy-700"
                      />
                      <button type="submit" className="btn btn-primary btn-sm">
                        <Upload size={15} />
                        {pdfUrl ? "Replace PDF" : "Upload PDF"}
                      </button>
                    </form>
                    <p className="mt-1 text-xs text-muted">
                      PDF only - max 10 MB. The brand can download it from the
                      Schedule billing section.
                    </p>
                  </div>

                  <div className="flex flex-col items-start justify-center gap-2 rounded-xl bg-ice p-4 lg:items-end">
                    <InvoicePaidCheckbox
                      invoiceId={invoice.id}
                      paid={invoice.status === "paid"}
                      disabled={!invoice.invoice_pdf_path}
                    />
                    <p className="text-xs text-muted">
                      {invoice.status === "paid"
                        ? "Payment confirmed. Participation is validated."
                        : !invoice.invoice_pdf_path
                          ? "Upload the invoice PDF before confirming payment."
                          : "Tick the checkbox once the brand has paid."}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="text-sm text-muted">
        Looking for brand event selections?{" "}
        <Link href="/admin/event-requests" className="font-600 text-brand hover:underline">
          Open event requests
        </Link>
        .
      </p>
    </div>
  );
}
