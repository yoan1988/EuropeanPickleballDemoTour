import PDFDocument from "pdfkit";
import { createAdminClient } from "@/lib/supabase/admin";
import { getInvoiceSettings, type InvoiceSettings } from "@/lib/invoice-settings";
import { INVOICE_LOGO_PNG_BASE64 } from "@/lib/invoice-logo";

const NAVY = "#142038";
const BRAND = "#285fbf";
const MUTED = "#5b6675";
const LINE = "#dfe5ee";

function money(cents: number, currency: string): string {
  return `${currency} ${(cents / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function dateLabel(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

function sellerName(settings: InvoiceSettings): string {
  return settings.legalName || settings.tradingName || "Pickleball Demo Tour";
}

function renderCreditNote({
  number,
  issueDate,
  reason,
  amountCents,
  currency,
  invoiceNumber,
  invoiceTitle,
  seller,
  buyer,
}: {
  number: string;
  issueDate: string;
  reason: string;
  amountCents: number;
  currency: string;
  invoiceNumber: string;
  invoiceTitle: string;
  seller: InvoiceSettings;
  buyer: { name: string; address: string; country: string; vat: string };
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    const width = doc.page.width - 96;

    doc.rect(0, 0, doc.page.width, 10).fill(BRAND);
    try {
      doc.image(Buffer.from(INVOICE_LOGO_PNG_BASE64, "base64"), 48, 42, { height: 38 });
    } catch {}
    doc.font("Helvetica-Bold").fontSize(22).fillColor(NAVY).text("CREDIT NOTE", 48, 48, { align: "right", width });
    doc.font("Helvetica").fontSize(10).fillColor(MUTED).text(number, 48, 76, { align: "right", width });

    let y = 125;
    doc.font("Helvetica-Bold").fontSize(10).fillColor(MUTED).text("SELLER", 48, y);
    doc.font("Helvetica").fontSize(10).fillColor(NAVY);
    const sellerLines = [
      sellerName(seller),
      seller.addressLine1,
      [seller.postalCode, seller.city].filter(Boolean).join(" "),
      seller.country,
      seller.vatNumber ? `VAT: ${seller.vatNumber}` : "",
      seller.contactEmail,
    ].filter(Boolean);
    doc.text(sellerLines.join("\n"), 48, y + 16, { lineGap: 2 });
    doc.font("Helvetica-Bold").fillColor(MUTED).text("CREDIT TO", 310, y);
    doc.font("Helvetica").fillColor(NAVY);
    const buyerLines = [buyer.name, buyer.address, buyer.country, buyer.vat ? `VAT: ${buyer.vat}` : ""].filter(Boolean);
    doc.text(buyerLines.join("\n"), 310, y + 16, { lineGap: 2 });

    y = 245;
    doc.roundedRect(48, y, width, 48, 8).fill("#f4f6fa");
    doc.font("Helvetica-Bold").fontSize(10).fillColor(MUTED).text("CREDIT NOTE NUMBER", 62, y + 10);
    doc.text("ISSUE DATE", 250, y + 10);
    doc.text("ORIGINAL INVOICE", 390, y + 10);
    doc.fontSize(11).fillColor(NAVY).text(number, 62, y + 25);
    doc.text(dateLabel(issueDate), 250, y + 25);
    doc.text(invoiceNumber, 390, y + 25, { width: width - 400 });

    y = 320;
    doc.font("Helvetica-Bold").fontSize(10).fillColor(MUTED).text("DESCRIPTION", 48, y);
    doc.text("AMOUNT", 400, y, { align: "right", width: width - 400 });
    y += 18;
    doc.moveTo(48, y).lineTo(48 + width, y).strokeColor(LINE).lineWidth(1).stroke();
    y += 12;
    doc.font("Helvetica-Bold").fontSize(12).fillColor(NAVY).text(`Credit note for ${invoiceTitle}`, 48, y, { width: 335 });
    y += 24;
    doc.font("Helvetica").fontSize(10).fillColor(MUTED).text(reason || "Adjustment on event participation invoice.", 48, y, { width: 335 });
    doc.font("Helvetica-Bold").fontSize(13).fillColor(NAVY).text(money(amountCents, currency), 400, 340, { align: "right", width: width - 400 });

    y = 430;
    doc.roundedRect(48, y, width, 52, 8).fill(NAVY);
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#ffffff").text("TOTAL CREDIT", 62, y + 20);
    doc.fontSize(18).text(money(amountCents, currency), 300, y + 15, { align: "right", width: width - 260 });

    doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(
      "This credit note reduces the amount due on the referenced invoice. Refunds are processed manually by the tour team to the original payment method.",
      48,
      520,
      { width, lineGap: 3 },
    );
    doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(
      `${sellerName(seller)} · ${seller.contactEmail}${seller.website ? ` · ${seller.website}` : ""}`,
      48,
      780,
      { width, align: "center" },
    );
    doc.end();
  });
}

export async function generateCreditNotePdfForRecord(
  creditNoteId: string,
): Promise<{ error?: string; pdfPath?: string }> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("credit_notes")
    .select("*, brands(*), brand_invoices(*, events(*))")
    .eq("id", creditNoteId)
    .maybeSingle();
  if (error || !data) return { error: "Credit note not found." };
  const row = data as unknown as {
    credit_note_number: string;
    issue_date: string;
    reason: string | null;
    amount_cents: number;
    currency: string;
    brand_id: string;
    invoice_id: string;
    brands?: Record<string, string | null> | null;
    brand_invoices?: {
      title: string;
      invoice_number: string | null;
      quote_number: string | null;
      buyer_snapshot?: {
        name?: string;
        addressLines?: string[];
        cityLine?: string;
        country?: string;
        vatNumber?: string;
      } | null;
    } | null;
  };
  const brand = row.brands ?? {};
  const invoice = row.brand_invoices ?? { title: "Event participation", invoice_number: null, quote_number: null };
  const snapshot = invoice.buyer_snapshot;
  const buyer = snapshot
    ? {
        name: snapshot.name ?? "Brand",
        address: [...(snapshot.addressLines ?? []), snapshot.cityLine ?? ""].filter(Boolean).join(", "),
        country: snapshot.country ?? "",
        vat: snapshot.vatNumber ?? "",
      }
    : {
        name: brand.legal_name || brand.name || "Brand",
        address: [brand.billing_address, [brand.billing_postal_code, brand.billing_city].filter(Boolean).join(" ")]
          .filter(Boolean)
          .join(", "),
        country: brand.billing_country ?? "",
        vat: brand.vat_number ?? "",
      };
  try {
    const settings = await getInvoiceSettings();
    const pdf = await renderCreditNote({
      number: row.credit_note_number,
      issueDate: row.issue_date,
      reason: row.reason ?? "",
      amountCents: row.amount_cents,
      currency: row.currency,
      invoiceNumber: invoice.invoice_number || invoice.quote_number || "—",
      invoiceTitle: invoice.title,
      seller: settings,
      buyer,
    });
    const path = `documents/${row.brand_id}/${row.invoice_id}/credit-note-${row.credit_note_number}.pdf`;
    const { error: uploadError } = await admin.storage
      .from("invoices")
      .upload(path, pdf, { contentType: "application/pdf", upsert: true });
    if (uploadError) return { error: "Could not store the credit note PDF." };
    await admin
      .from("credit_notes")
      .update({ pdf_path: path, updated_at: new Date().toISOString() })
      .eq("id", creditNoteId);
    return { pdfPath: path };
  } catch (renderError) {
    console.error("Credit note PDF render failed:", renderError);
    return { error: "Credit note PDF generation failed." };
  }
}
