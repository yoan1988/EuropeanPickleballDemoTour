import PDFDocument from "pdfkit";
import { createAdminClient } from "@/lib/supabase/admin";
import { getInvoiceSettings } from "@/lib/invoice-settings";
import { INVOICE_LOGO_PNG_BASE64 } from "@/lib/invoice-logo";
import type { BrandRefund } from "@/lib/types";

const NAVY = "#142038";
const BRAND = "#285fbf";
const MUTED = "#5b6675";
const LINE = "#dfe5ee";
const ICE = "#f4f6fa";

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function formatPdfDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

function money(cents: number, currency = "EUR"): string {
  return `${currency} ${(cents / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export async function generateRefundPdfForRecord(
  refundId: string,
): Promise<{ error?: string; pdfPath?: string; refundNumber?: string }> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_refunds")
    .select("*, brands(*), events(*), brand_invoices(*)")
    .eq("id", refundId)
    .maybeSingle();
  if (error || !data) return { error: "Refund record not found." };
  const refund = data as unknown as BrandRefund & {
    brands?: Record<string, unknown> | Record<string, unknown>[] | null;
    events?: Record<string, unknown> | Record<string, unknown>[] | null;
    brand_invoices?: Record<string, unknown> | Record<string, unknown>[] | null;
  };
  const brand = one(refund.brands) as {
    name?: string;
    legal_name?: string | null;
    billing_address?: string | null;
    billing_city?: string | null;
    billing_postal_code?: string | null;
    billing_country?: string | null;
    vat_number?: string | null;
    billing_email?: string | null;
    contact_email?: string | null;
  } | null;
  const event = one(refund.events) as { title?: string; city?: string; country?: string; start_date?: string } | null;
  const invoice = one(refund.brand_invoices) as {
    title?: string;
    quote_number?: string | null;
    invoice_number?: string | null;
    paid_at?: string | null;
    amount_cents?: number | null;
  } | null;

  const settings = await getInvoiceSettings();
  const { data: wa } = await admin
    .from("site_settings")
    .select("value")
    .eq("key", "whatsappNumber")
    .maybeSingle();
  const whatsapp = typeof wa?.value === "string" ? wa.value.trim() : "";
  const sellerName = settings.legalName || "Pickleball Demo Tour";
  const sellerLines = [
    sellerName,
    settings.tradingName && settings.tradingName !== sellerName ? settings.tradingName : "",
    settings.addressLine1,
    settings.addressLine2,
    [settings.postalCode, settings.city].filter(Boolean).join(" "),
    settings.country,
    settings.registrationNumber ? `Reg. no.: ${settings.registrationNumber}` : "",
    settings.contactEmail,
    settings.contactPhone,
    whatsapp ? `WhatsApp: ${whatsapp}` : "",
  ].filter(Boolean);
  const buyerLines = [
    brand?.legal_name || brand?.name || "Brand",
    brand?.billing_address,
    [brand?.billing_postal_code, brand?.billing_city].filter(Boolean).join(" "),
    brand?.billing_country,
    brand?.vat_number ? `VAT: ${brand.vat_number}` : "",
    brand?.billing_email || brand?.contact_email,
  ].filter(Boolean) as string[];

  const invoiceNumber = invoice?.invoice_number ?? invoice?.quote_number ?? "—";
  const title = event?.title ?? invoice?.title ?? "Event participation";
  const issueDate = refund.issue_date || new Date().toISOString().slice(0, 10);
  const statusLabel = refund.status === "refunded" ? "Refunded" : "Pending manual refund";
  const pdfPath = `refunds/${refund.brand_id}/${refund.id}/refund-${refund.refund_number}.pdf`;

  const pdf = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 46,
      bufferPages: true,
      info: {
        Title: `Refund document ${refund.refund_number}`,
        Author: sellerName,
        Subject: "Event participation refund",
      },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    const pageWidth = doc.page.width;
    const contentWidth = pageWidth - 92;

    const header = () => {
      doc.rect(0, 0, pageWidth, 3).fill(BRAND);
      doc.image(Buffer.from(INVOICE_LOGO_PNG_BASE64, "base64"), 46, 32, { height: 48 });
      doc.font("Helvetica-Bold").fontSize(20).fillColor(NAVY).text("REFUND DOCUMENT", pageWidth - 310, 35, { width: 264, align: "right" });
      doc.font("Helvetica").fontSize(10).fillColor(MUTED).text(refund.refund_number, pageWidth - 310, 64, { width: 264, align: "right" });
      doc.moveTo(46, 104).lineTo(pageWidth - 46, 104).strokeColor(LINE).lineWidth(0.8).stroke();
      doc.fillColor(NAVY);
    };

    const footer = () => {
      const range = doc.bufferedPageRange();
      if (range.count <= 1) return;
      for (let index = 0; index < range.count; index += 1) {
        doc.switchToPage(index);
        const oldBottom = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;
        doc.fillColor(MUTED).font("Helvetica").fontSize(7.5).text(`Page ${index + 1} of ${range.count}`, pageWidth - 130, doc.page.height - 30, { width: 84, align: "right", lineBreak: false });
        doc.page.margins.bottom = oldBottom;
      }
    };

    header();
    let y = 132;

    doc.roundedRect(46, y, contentWidth, 50, 8).fill(ICE);
    const metaCols = [
      ["Issue date", formatPdfDate(issueDate)],
      ["Original invoice", invoiceNumber],
      ["Refund status", statusLabel],
    ];
    metaCols.forEach(([label, value], index) => {
      const x = 58 + index * (contentWidth / 3);
      doc.fillColor(MUTED).font("Helvetica-Bold").fontSize(7.5).text(label.toUpperCase(), x, y + 14, { width: contentWidth / 3 - 12 });
      doc.fillColor(NAVY).font("Helvetica").fontSize(10).text(value, x, y + 28, { width: contentWidth / 3 - 12 });
    });
    y += 68;

    const boxWidth = (contentWidth - 14) / 2;
    const addressHeight = Math.max(
      doc.heightOfString(sellerLines.join("\n"), { width: boxWidth - 28, lineGap: 2 }),
      doc.heightOfString(buyerLines.join("\n"), { width: boxWidth - 28, lineGap: 2 }),
    ) + 44;
    doc.roundedRect(46, y, boxWidth, addressHeight, 8).fillAndStroke("#ffffff", LINE);
    doc.roundedRect(46 + boxWidth + 14, y, boxWidth, addressHeight, 8).fillAndStroke("#ffffff", LINE);
    doc.fillColor(BRAND).font("Helvetica-Bold").fontSize(7.5).text("FROM", 60, y + 12, { lineBreak: false });
    doc.fillColor(NAVY).font("Helvetica").fontSize(9).text(sellerLines.join("\n"), 60, y + 28, { width: boxWidth - 28, lineGap: 2 });
    doc.fillColor(BRAND).font("Helvetica-Bold").fontSize(7.5).text("BILL TO", 60 + boxWidth + 14, y + 12, { lineBreak: false });
    doc.fillColor(NAVY).font("Helvetica").fontSize(9).text(buyerLines.join("\n"), 60 + boxWidth + 14, y + 28, { width: boxWidth - 28, lineGap: 2 });
    y += addressHeight + 20;

    doc.rect(46, y, contentWidth, 26).fill(NAVY);
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(8);
    doc.text("DESCRIPTION", 54, y + 8, { width: 300, lineBreak: false });
    doc.text("QTY", 360, y + 8, { width: 40, align: "right", lineBreak: false });
    doc.text("AMOUNT", 420, y + 8, { width: 120, align: "right", lineBreak: false });
    y += 26;

    const detail = `Event: ${title} · Original invoice ${invoiceNumber}${invoice?.paid_at ? ` · Paid ${formatPdfDate(invoice.paid_at)}` : ""}`;
    const descHeight = doc.heightOfString(`Refund — ${title}`, { width: 290 });
    const detailHeight = doc.heightOfString(detail, { width: 290 });
    const rowHeight = Math.max(36, descHeight + detailHeight + 18);
    doc.fillColor(NAVY).font("Helvetica-Bold").fontSize(9).text(`Refund — ${title}`, 54, y + 8, { width: 290 });
    doc.fillColor(MUTED).font("Helvetica").fontSize(7.8).text(detail, 54, y + 8 + descHeight + 2, { width: 290 });
    doc.fillColor(NAVY).font("Helvetica-Bold").fontSize(9);
    doc.text("1", 360, y + 8, { width: 40, align: "right" });
    doc.text(money(refund.amount_cents, refund.currency || "EUR"), 420, y + 8, { width: 120, align: "right" });
    y += rowHeight;
    doc.moveTo(46, y).lineTo(pageWidth - 46, y).strokeColor(LINE).lineWidth(0.6).stroke();
    y += 14;

    doc.fillColor(MUTED).font("Helvetica").fontSize(9).text("TOTAL REFUND", 320, y, { width: 110 });
    doc.fillColor(BRAND).font("Helvetica-Bold").fontSize(15).text(money(refund.amount_cents, refund.currency || "EUR"), 420, y - 3, { width: 120, align: "right" });
    y += 34;

    const reasonLines = [
      `Status: ${statusLabel}`,
      refund.reason ? `Reason: ${refund.reason}` : "",
      `Original invoice: ${invoiceNumber}${invoice?.amount_cents ? ` (${money(invoice.amount_cents)})` : ""}`,
      "Refund method: Manual refund processed by the Pickleball Demo Tour team.",
    ].filter(Boolean);
    const boxHeight = 40 + doc.heightOfString(reasonLines.join("\n"), { width: contentWidth - 28, lineGap: 3 });
    doc.roundedRect(46, y, contentWidth, boxHeight, 8).fillAndStroke(ICE, LINE);
    doc.fillColor(BRAND).font("Helvetica-Bold").fontSize(8).text("REFUND DETAILS", 60, y + 12, { lineBreak: false });
    doc.fillColor(NAVY).font("Helvetica").fontSize(8.5).text(reasonLines.join("\n"), 60, y + 28, { width: contentWidth - 28, lineGap: 3 });
    y += boxHeight + 16;
    doc.fillColor(MUTED).font("Helvetica").fontSize(8).text(
      "This refund document records the cancellation of the event participation above. The original invoice has been cancelled. The refund is processed manually by the Pickleball Demo Tour team; your Billing page shows the current refund status.",
      46, y, { width: contentWidth, align: "center", lineGap: 2 },
    );
    footer();
    doc.end();
  });

  const { error: uploadError } = await admin.storage
    .from("invoices")
    .upload(pdfPath, pdf, { contentType: "application/pdf", upsert: true });
  if (uploadError) return { error: `Could not store refund document: ${uploadError.message}` };
  const { error: updateError } = await admin
    .from("brand_refunds")
    .update({ pdf_path: pdfPath, issue_date: issueDate, updated_at: new Date().toISOString() })
    .eq("id", refund.id);
  if (updateError) return { error: "Refund document stored but record could not be updated." };
  return { pdfPath, refundNumber: refund.refund_number };
}
