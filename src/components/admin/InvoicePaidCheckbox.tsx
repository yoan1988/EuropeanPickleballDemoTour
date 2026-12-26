"use client";

import { markInvoicePaid } from "@/actions/invoices";

export default function InvoicePaidCheckbox({
  invoiceId,
  paid,
  disabled,
}: {
  invoiceId: string;
  paid: boolean;
  disabled?: boolean;
}) {
  return (
    <form action={markInvoicePaid}>
      <input type="hidden" name="invoice_id" value={invoiceId} />
      <label
        className={`inline-flex items-center gap-2 text-sm font-600 ${
          paid ? "text-emerald-700" : disabled ? "text-muted" : "text-navy"
        }`}
        title={
          disabled && !paid
            ? "Upload the invoice PDF first, then confirm payment."
            : "Tick once the brand has paid the invoice."
        }
      >
        <input
          type="checkbox"
          defaultChecked={paid}
          disabled={paid || disabled}
          onChange={(event) => {
            if (!event.target.checked) return;
            if (!window.confirm("Confirm this payment? This converts the quote into a final paid invoice.")) {
              event.target.checked = false;
              return;
            }
            event.currentTarget.form?.requestSubmit();
          }}
          className="h-5 w-5 accent-[#285fbf]"
        />
        Paid
      </label>
    </form>
  );
}
