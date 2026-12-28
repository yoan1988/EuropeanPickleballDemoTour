"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Download,
  RefreshCw,
  Send,
} from "lucide-react";
import {
  generateInvoiceDocument,
  sendInvoiceDocument,
} from "@/actions/admin-invoicing";
import { cancelInvoice } from "@/actions/invoices";

export default function InvoiceActionsDropdown({
  invoiceId,
  quoteUrl,
  invoiceUrl,
  status,
}: {
  invoiceId: string;
  quoteUrl?: string | null;
  invoiceUrl?: string | null;
  status: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const itemClass =
    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-600 text-navy transition-colors hover:bg-ice";
  const disabledClass =
    "flex w-full cursor-not-allowed items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-500 text-muted opacity-60";

  return (
    <div className="relative inline-block" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="btn btn-secondary btn-sm"
      >
        Actions
        <ChevronDown
          size={14}
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute left-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-white p-1.5 shadow-card"
        >
          {quoteUrl ? (
            <a
              role="menuitem"
              href={quoteUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <Download size={15} className="shrink-0 text-brand-ink" />
              Download quote PDF
            </a>
          ) : (
            <span role="menuitem" aria-disabled="true" className={disabledClass}>
              <Download size={15} className="shrink-0" />
              Download quote PDF
            </span>
          )}
          {invoiceUrl ? (
            <a
              role="menuitem"
              href={invoiceUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <Download size={15} className="shrink-0 text-brand-ink" />
              Download invoice PDF
            </a>
          ) : (
            <span role="menuitem" aria-disabled="true" className={disabledClass}>
              <Download size={15} className="shrink-0" />
              Download invoice PDF
            </span>
          )}
          <form action={generateInvoiceDocument}>
            <input type="hidden" name="invoice_id" value={invoiceId} />
            <button type="submit" role="menuitem" className={itemClass}>
              <RefreshCw size={15} className="shrink-0 text-brand-ink" />
              Generate / regenerate invoice PDF
            </button>
          </form>
          <form action={sendInvoiceDocument}>
            <input type="hidden" name="invoice_id" value={invoiceId} />
            <button type="submit" role="menuitem" className={itemClass}>
              <Send size={15} className="shrink-0 text-brand-ink" />
              Send invoice to brand
            </button>
          </form>
          {(status === "requested" || status === "sent") && (
            <form
              action={cancelInvoice}
              onSubmit={(event) => {
                if (!window.confirm("Cancel this invoice/quote? The brand will no longer see it as payable.")) {
                  event.preventDefault();
                }
              }}
            >
              <input type="hidden" name="invoice_id" value={invoiceId} />
              <button type="submit" role="menuitem" className={`${itemClass} text-red-700`}>
                Cancel invoice / quote
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
