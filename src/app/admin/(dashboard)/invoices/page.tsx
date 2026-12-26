import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  FileText,
  Receipt,
  SlidersHorizontal,
} from "lucide-react";
import CollapsibleCard from "@/components/ui/CollapsibleCard";
import InvoicePaidCheckbox from "@/components/admin/InvoicePaidCheckbox";
import AdminFilters, { type AdminFilterField } from "@/components/admin/AdminFilters";
import { generateInvoiceDocument, sendInvoiceDocument } from "@/actions/admin-invoicing";
import { getInvoiceSettings, missingInvoiceSettings } from "@/lib/invoice-settings";
import AdminAlert from "@/components/admin/AdminAlert";
import { generateRefundDocument, markRefundRefunded } from "@/actions/refunds";
import { getAllInvoices, getAdminEventRequests } from "@/lib/brand-portal";
import { getAllRefunds } from "@/lib/refunds";
import { getInvoiceSignedUrl } from "@/lib/invoices";
import { formatDateTime, formatEventDate } from "@/lib/format";
import { formatEuros } from "@/lib/pricing";
import type { BrandInvoice } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Billing & invoices",
  robots: { index: false, follow: false },
};

const PAGE_SIZE = 30;

const STATUS_META = {
  requested: {
    label: "Quote requested",
    className: "bg-amber-100 text-amber-800",
  },
  sent: { label: "Quote sent", className: "bg-blue-100 text-blue-800" },
  paid: { label: "Invoice paid", className: "bg-emerald-100 text-emerald-700" },
  cancelled: { label: "Cancelled", className: "bg-slate-100 text-slate-600" },
} as const;

const REQUEST_STATUS_META = {
  requested: { label: "Requested", className: "bg-amber-100 text-amber-800" },
  invoiced: { label: "Invoiced", className: "bg-blue-100 text-blue-800" },
  paid: { label: "Paid", className: "bg-emerald-100 text-emerald-700" },
} as const;

const STATUS_ORDER: Record<BrandInvoice["status"], number> = {
  requested: 0,
  sent: 1,
  paid: 2,
  cancelled: 3,
};

type RequestRow = Awaited<ReturnType<typeof getAdminEventRequests>>[number] & {
  events?: {
    title: string;
    city: string;
    country: string;
    start_date: string;
    price_cents?: number | null;
    currency?: string | null;
  } | null;
};

export default async function AdminInvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{
    uploaded?: string;
    paid?: string;
    error?: string;
    generated?: string;
    sent_doc?: string;
    tab?: string;
    status?: string;
    q?: string;
    page?: string;
    refunded?: string;
  }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const invoiceSettings = await getInvoiceSettings();
  const missingSetup = missingInvoiceSettings(invoiceSettings);
  const tab = params.tab === "selections" ? "selections" : params.tab === "refunds" ? "refunds" : "invoices";
  const q = (params.q ?? "").trim().toLowerCase();
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  const allInvoices = tab === "invoices" ? await getAllInvoices() : [];
  const allRequests = tab === "selections" ? ((await getAdminEventRequests()) as RequestRow[]) : [];
  const allRefunds = tab === "refunds" ? await getAllRefunds() : [];
  const refundLinks = await Promise.all(allRefunds.map((refund) => getInvoiceSignedUrl(refund.pdf_path)));
  const invoiceStatuses = ["requested", "sent", "paid", "cancelled"] as const;
  const requestStatuses = ["requested", "invoiced", "paid"] as const;
  const invoiceStatus = invoiceStatuses.includes(params.status as (typeof invoiceStatuses)[number])
    ? (params.status as (typeof invoiceStatuses)[number])
    : "all";
  const requestStatus = requestStatuses.includes(params.status as (typeof requestStatuses)[number])
    ? (params.status as (typeof requestStatuses)[number])
    : "all";

  const getBrand = (row: { brands?: { name: string; contact_email: string | null } | { name: string; contact_email: string | null }[] | null }) =>
    Array.isArray(row.brands) ? row.brands[0] : row.brands;
  const getEvent = (row: { events?: { title: string; city: string; country: string; start_date: string } | { title: string; city: string; country: string; start_date: string }[] | null }) =>
    Array.isArray(row.events) ? row.events[0] : row.events;

  const filteredInvoices = [...allInvoices]
    .filter((invoice) => {
      if (invoiceStatus !== "all" && invoice.status !== invoiceStatus) return false;
      if (!q) return true;
      const brand = getBrand(invoice);
      const event = getEvent(invoice);
      return [brand?.name ?? "", event?.title ?? "", invoice.title].join(" ").toLowerCase().includes(q);
    })
    .sort((a, b) => {
      const statusDiff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
      if (statusDiff !== 0) return statusDiff;
      return b.created_at.localeCompare(a.created_at);
    });
  const invoicePages = Math.max(1, Math.ceil(filteredInvoices.length / PAGE_SIZE));
  const closedPage = Math.min(page, invoicePages);
  const pageInvoices = filteredInvoices.slice((closedPage - 1) * PAGE_SIZE, closedPage * PAGE_SIZE);
  const pdfLinks = await Promise.all(
    pageInvoices.map(async (invoice) => ({
      quote: await getInvoiceSignedUrl(invoice.quote_pdf_path),
      invoice: await getInvoiceSignedUrl(invoice.invoice_pdf_path),
    })),
  );

  const filteredRequests = allRequests.filter((request) => {
    if (requestStatus !== "all" && request.status !== requestStatus) return false;
    if (!q) return true;
    const brand = getBrand(request);
    const event = getEvent(request);
    return [brand?.name ?? "", event?.title ?? ""].join(" ").toLowerCase().includes(q);
  });
  const requestPages = Math.max(1, Math.ceil(filteredRequests.length / PAGE_SIZE));
  const closedRequestPage = Math.min(page, requestPages);
  const pageRequests = filteredRequests.slice(
    (closedRequestPage - 1) * PAGE_SIZE,
    closedRequestPage * PAGE_SIZE,
  );

  const buildHref = (next: { tab?: string; status?: string; q?: string; page?: number }) => {
    const search = new URLSearchParams();
    const nextTab = next.tab ?? tab;
    if (nextTab !== "invoices") search.set("tab", nextTab);
    if (next.status && next.status !== "all") search.set("status", next.status);
    if (next.q) search.set("q", next.q);
    if ((next.page ?? 1) > 1) search.set("page", String(next.page));
    const text = search.toString();
    return `/admin/invoices${text ? `?${text}` : ""}`;
  };

  const currentStatus = tab === "invoices" ? invoiceStatus : requestStatus;
  const filterFields: AdminFilterField[] = [
    {
      name: "q",
      label: "Search",
      type: "search",
      value: params.q ?? "",
      placeholder: "Brand, event or invoice...",
      wide: true,
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      value: currentStatus,
      options: [
        { value: "all", label: "All statuses" },
        ...(tab === "invoices"
          ? invoiceStatuses.map((item) => ({ value: item, label: STATUS_META[item].label }))
          : requestStatuses.map((item) => ({ value: item, label: REQUEST_STATUS_META[item].label }))),
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">
            Billing operations
          </p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
            Billing &amp; invoices
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
            Review brand event selections, upload invoice PDFs and confirm payments. Event amounts come automatically from the event&apos;s regional price.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={buildHref({ tab: "invoices", status: "all", page: 1 })}
          className={`rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] ${
            tab === "invoices" ? "bg-navy text-white" : "bg-white text-navy shadow-soft hover:bg-ice"
          }`}
        >
          Invoices ({allInvoices.length})
        </Link>
        <Link
          href={buildHref({ tab: "selections", status: "all", page: 1 })}
          className={`rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] ${
            tab === "selections" ? "bg-navy text-white" : "bg-white text-navy shadow-soft hover:bg-ice"
          }`}
        >
          Event selections
        </Link>
        <Link
          href={buildHref({ tab: "refunds", status: "all", page: 1 })}
          className={`rounded-lg px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] ${
            tab === "refunds" ? "bg-navy text-white" : "bg-white text-navy shadow-soft hover:bg-ice"
          }`}
        >
          Refunds ({allRefunds.length})
        </Link>
      </div>

      {missingSetup.length > 0 && (
        <AdminAlert tone="warning">
          PDF generation needs invoicing details: <strong>{missingSetup.join(", ")}</strong>.{" "}
          <Link href="/admin/settings?tab=invoicing" className="font-700 underline">Open Invoicing settings</Link>
        </AdminAlert>
      )}
      {params.generated && (
        <AdminAlert tone="success">{tab === "refunds" ? "Refund document generated and stored." : "Document PDF generated and stored. It is available for admin and brand download."}</AdminAlert>
      )}
      {params.refunded && (
        <AdminAlert tone="success">Refund marked as processed. The brand has been notified.</AdminAlert>
      )}
      {params.sent_doc && (
        <AdminAlert tone="success">Document emailed to the brand with the PDF attached.</AdminAlert>
      )}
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

      {tab !== "refunds" && (
      <CollapsibleCard
        title="Filters"
        description="Search and filter invoices or event selections."
        icon={SlidersHorizontal}
        defaultOpen={Boolean(q || currentStatus !== "all")}
        openLabel="Show filters"
        closeLabel="Hide filters"
        badge={
          q || currentStatus !== "all" ? (
            <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white group-open:bg-white/20">
              {(q ? 1 : 0) + (currentStatus !== "all" ? 1 : 0)}
            </span>
          ) : undefined
        }
      >
        <AdminFilters fields={filterFields} />
        <p className="mt-3 text-xs text-muted">
          {tab === "invoices" ? filteredInvoices.length : filteredRequests.length} result(s)
        </p>
      </CollapsibleCard>
      )}

      {tab === "refunds" ? (
        allRefunds.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand"><Receipt size={24} /></span>
            <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No refunds</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">Refund documents are created automatically when an event with paid brand fees is cancelled.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {allRefunds.map((refund, index) => {
              const brand = getBrand(refund);
              const event = getEvent(refund);
              return (
                <article key={refund.id} className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-brand/10 px-2.5 py-1 font-display text-xs font-700 uppercase tracking-[0.06em] text-brand">Refund · {refund.refund_number}</span>
                        <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${
                          refund.status === "refunded" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"
                        }`}>
                          {refund.status === "refunded" ? "Refunded" : "Pending manual refund"}
                        </span>
                      </div>
                      <h2 className="mt-2 font-display text-2xl font-800 uppercase text-navy">{brand?.name ?? "Brand"}</h2>
                      <p className="mt-1 text-sm font-600 text-navy">{event?.title ?? "Event cancelled"}</p>
                      <p className="mt-1 text-xs text-muted">
                        Issued {formatDateTime(refund.issue_date)}
                        {refund.refunded_at ? ` · refunded ${formatDateTime(refund.refunded_at)}` : ""}
                      </p>
                      {refund.reason && <p className="mt-1 text-xs text-muted">Reason: {refund.reason}</p>}
                    </div>
                    <p className="font-display text-3xl font-800 text-navy">{formatEuros(refund.amount_cents)}</p>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                    {refundLinks[index] && (
                      <a href={refundLinks[index] as string} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                        <Download size={15} /> Download refund PDF
                      </a>
                    )}
                    {!refund.pdf_path && (
                      <form action={generateRefundDocument}>
                        <input type="hidden" name="refund_id" value={refund.id} />
                        <button type="submit" className="btn btn-secondary btn-sm">Generate refund PDF</button>
                      </form>
                    )}
                    {refund.status === "pending" && (
                      <form action={markRefundRefunded}>
                        <input type="hidden" name="refund_id" value={refund.id} />
                        <button type="submit" className="btn btn-primary btn-sm">Mark refund processed</button>
                      </form>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : tab === "invoices" ? (
        filteredInvoices.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
              <Receipt size={24} />
            </span>
            <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No invoice requests</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              When a brand requests an invoice for selected events, it appears here with its regional price.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {pageInvoices.map((invoice, index) => {
              const brand = getBrand(invoice);
              const event = getEvent(invoice);
              const meta = STATUS_META[invoice.status];
              return (
                <article key={invoice.id} className={`rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6 ${invoice.status === "requested" ? "needs-action" : ""}`}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-brand/10 px-2.5 py-1 font-display text-xs font-700 uppercase tracking-[0.06em] text-brand">
                          {invoice.status === "paid" ? "Invoice" : "Quote"} · {invoice.status === "paid" ? invoice.invoice_number ?? "Pending number" : invoice.quote_number ?? "Pending number"}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${meta.className}`}>
                          {meta.label}
                        </span>
                      </div>
                      <h2 className="mt-2 font-display text-2xl font-800 uppercase text-navy">
                        {brand?.name ?? "Brand"}
                      </h2>
                      <p className="mt-1 text-sm font-600 text-navy">{invoice.title}</p>
                      {event && (
                        <p className="mt-0.5 text-sm text-muted">
                          {formatEventDate(event.start_date)} - {event.city}, {event.country}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-muted">
                        Requested {formatDateTime(invoice.created_at)}
                        {invoice.paid_at ? ` - paid ${formatDateTime(invoice.paid_at)}` : ""}
                      </p>
                      {brand?.contact_email && (
                        <p className="mt-1 text-sm">
                          <a href={`mailto:${brand.contact_email}`} className="font-600 text-brand underline underline-offset-2">
                            {brand.contact_email}
                          </a>
                        </p>
                      )}
                    </div>
                    <p className="font-display text-3xl font-800 text-navy">
                      {formatEuros(invoice.amount_cents)}
                    </p>
                  </div>

                  {invoice.status !== "cancelled" && (
                  <div className="mt-5 grid gap-4 border-t border-line pt-4 lg:grid-cols-2">
                    <div>
                      <div className="flex flex-wrap gap-2">
                        {pdfLinks[index]?.quote && (
                          <a href={pdfLinks[index].quote as string} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                            <Download size={15} /> Download quote PDF
                          </a>
                        )}
                        {pdfLinks[index]?.invoice && (
                          <a href={pdfLinks[index].invoice as string} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                            <Download size={15} /> Download invoice PDF
                          </a>
                        )}
                        {!pdfLinks[index]?.quote && !pdfLinks[index]?.invoice && (
                          <p className="flex items-center gap-2 text-sm text-muted">
                            <FileText size={16} /> No PDF generated yet.
                          </p>
                        )}
                      </div>
                      {invoice.document_error && (
                        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{invoice.document_error}</p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <form action={generateInvoiceDocument}>
                          <input type="hidden" name="invoice_id" value={invoice.id} />
                          <button type="submit" className="btn btn-secondary btn-sm">
                            {invoice.status === "paid" ? "Generate / regenerate invoice PDF" : "Generate / regenerate quote PDF"}
                          </button>
                        </form>
                        <form action={sendInvoiceDocument}>
                          <input type="hidden" name="invoice_id" value={invoice.id} />
                          <button type="submit" className="btn btn-primary btn-sm">
                            {invoice.status === "paid" ? "Send invoice to brand" : "Send quote to brand"}
                          </button>
                        </form>
                      </div>
                      <p className="mt-2 text-xs text-muted">
                        PDFs use Settings → Invoicing legal/bank details and the brand billing details. Quotes and invoices are stored in the private invoices bucket.
                      </p>
                    </div>
                    <div className="flex flex-col items-start justify-center gap-2 rounded-xl bg-ice p-4 lg:items-end">
                      <InvoicePaidCheckbox
                        invoiceId={invoice.id}
                        paid={invoice.status === "paid"}
                      />
                      <p className="text-xs text-muted">
                        {invoice.status === "paid"
                          ? "Payment confirmed. The document is now a final invoice."
                          : "Tick once payment is confirmed. This converts the quote into an invoice and generates the final invoice PDF."}
                      </p>
                    </div>
                  </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : filteredRequests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
            <Receipt size={24} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No event selections</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Brands selecting events in their Schedule tab will appear here. Invoice actions are managed in the Invoices tab.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pageRequests.map((request) => {
            const brand = getBrand(request);
            const event = getEvent(request);
            const meta = REQUEST_STATUS_META[request.status];
            const pricedEvent = request.events && !Array.isArray(request.events) ? request.events : null;
            return (
              <article key={request.id} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-2xl font-800 uppercase text-navy">{brand?.name ?? "Brand"}</h2>
                      <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${meta.className}`}>
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-600 text-navy">{event?.title ?? "Event"}</p>
                    {event && (
                      <p className="mt-0.5 text-sm text-muted">
                        {formatEventDate(event.start_date)} - {event.city}, {event.country}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted">Requested {formatDateTime(request.created_at)}</p>
                    {brand?.contact_email && (
                      <p className="mt-1 text-sm">
                        <a href={`mailto:${brand.contact_email}`} className="font-600 text-brand underline underline-offset-2">
                          {brand.contact_email}
                        </a>
                      </p>
                    )}
                  </div>
                  {typeof pricedEvent?.price_cents === "number" && pricedEvent.price_cents > 0 && (
                    <p className="font-display text-2xl font-800 text-navy">
                      {formatEuros(pricedEvent.price_cents, pricedEvent.currency ?? "EUR")}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {tab === "invoices" && invoicePages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: invoicePages }, (_, index) => index + 1).map((number) => (
            <Link
              key={number}
              href={buildHref({ page: number })}
              className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-600 ${
                number === closedPage ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"
              }`}
            >
              {number}
            </Link>
          ))}
        </div>
      )}
      {tab === "selections" && requestPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: requestPages }, (_, index) => index + 1).map((number) => (
            <Link
              key={number}
              href={buildHref({ page: number })}
              className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-600 ${
                number === closedRequestPage ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"
              }`}
            >
              {number}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
