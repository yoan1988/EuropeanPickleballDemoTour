import { randomUUID } from "crypto";
import PDFDocument from "pdfkit";
import { createAdminClient } from "@/lib/supabase/admin";
import { getInvoiceSettings, missingInvoiceSettings, type InvoiceSettings } from "@/lib/invoice-settings";
import { formatEventDate } from "@/lib/format";
import { pricingTrackForCategory, PRICING_TRACK_LABELS } from "@/lib/pricing";
import { getEmailTranslator, sendAdminReplyEmail } from "@/lib/email";
import { resolveSignatureForContext } from "@/lib/email-signatures";
import { EMAIL_ATTACHMENT_BUCKET } from "@/lib/email-attachments";
import type { AdminContext } from "@/lib/auth";
import type { Brand, EventRow } from "@/lib/types";
import { INVOICE_LOGO_PNG_BASE64 } from "@/lib/invoice-logo";

const NAVY = "#0d2650";
const BRAND = "#52b1e8";
const MUTED = "#5b6675";
const LINE = "#e2e5ea";
const ICE = "#f4f5f6";
const EURO = "EUR";

interface SellerSnapshot {
  legalName: string;
  tradingName: string;
  addressLines: string[];
  cityLine: string;
  country: string;
  vatNumber: string;
  registrationNumber: string;
  email: string;
  phone: string;
  whatsapp: string;
  website: string;
}

interface BuyerSnapshot {
  name: string;
  addressLines: string[];
  cityLine: string;
  country: string;
  vatNumber: string;
  registrationNumber: string;
  contactName: string;
  email: string;
}

interface BankSnapshot {
  accountHolder: string;
  bankName: string;
  iban: string;
  bic: string;
  quoteValidDays: number;
  legalNotes: string;
  paymentInstructions: string;
}

interface InvoiceLineItem {
  description: string;
  detail: string;
  quantity: number;
  unitAmountCents: number;
  totalCents: number;
}

interface InvoiceDbRow {
  id: string;
  brand_id: string;
  event_id: string | null;
  title: string;
  amount_cents: number;
  status: "requested" | "sent" | "invoice_issued" | "paid" | "partially_refunded" | "refunded" | "cancelled";
  document_type: "quote" | "invoice";
  quote_number: string | null;
  invoice_number: string | null;
  issue_date: string | null;
  valid_until: string | null;
  seller_snapshot: SellerSnapshot | null;
  buyer_snapshot: BuyerSnapshot | null;
  bank_snapshot: BankSnapshot | null;
  line_items: InvoiceLineItem[] | null;
  tax_notes: string | null;
  quote_pdf_path: string | null;
  invoice_pdf_path: string | null;
  paid_at: string | null;
  sent_at: string | null;
  brands?: Brand | Brand[] | null;
  events?: EventRow | EventRow[] | null;
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function formatPdfDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

function money(cents: number, currency = EURO): string {
  return `${currency} ${(cents / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function sellerFromSettings(settings: InvoiceSettings, whatsapp: string): SellerSnapshot {
  return {
    legalName: settings.legalName,
    tradingName: settings.tradingName,
    addressLines: [settings.addressLine1, settings.addressLine2].filter(Boolean),
    cityLine: [settings.postalCode, settings.city].filter(Boolean).join(" "),
    country: settings.country,
    vatNumber: settings.vatNumber,
    registrationNumber: settings.registrationNumber,
    email: settings.contactEmail,
    phone: settings.contactPhone,
    whatsapp,
    website: settings.website,
  };
}

async function getAdminWhatsAppNumber(): Promise<string> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("site_settings")
    .select("value")
    .eq("key", "whatsappNumber")
    .maybeSingle();
  return typeof data?.value === "string" ? data.value.trim() : "";
}

function bankFromSettings(settings: InvoiceSettings): BankSnapshot {
  return {
    accountHolder: settings.bankAccountHolder,
    bankName: settings.bankName,
    iban: settings.iban,
    bic: settings.bic,
    quoteValidDays: settings.quoteValidDays,
    legalNotes: settings.legalNotes,
    paymentInstructions: settings.paymentInstructions,
  };
}

function buyerFromBrand(brand: Brand | null): BuyerSnapshot {
  return {
    name: brand?.legal_name || brand?.name || "Brand",
    addressLines: [brand?.billing_address, brand?.registration_number ? `Registration: ${brand.registration_number}` : ""].filter((item): item is string => Boolean(item)),
    cityLine: [brand?.billing_postal_code, brand?.billing_city].filter(Boolean).join(" "),
    country: brand?.billing_country ?? "",
    vatNumber: brand?.vat_number ?? "",
    registrationNumber: brand?.registration_number ?? "",
    contactName: brand?.billing_contact_name ?? "",
    email: brand?.billing_email || brand?.contact_email || "",
  };
}

function missingBuyer(brand: Brand | null): string[] {
  const missing: string[] = [];
  if (!brand) return ["Brand"];
  if (!brand.billing_address) missing.push("Billing address");
  if (!brand.billing_city) missing.push("Billing city");
  if (!brand.billing_country) missing.push("Billing country");
  return missing;
}

function wrapMoney(cents: number): string {
  return money(cents, EURO);
}

function buildLineItems(invoice: InvoiceDbRow, event: EventRow | null): InvoiceLineItem[] {
  if (Array.isArray(invoice.line_items) && invoice.line_items.length > 0) return invoice.line_items;
  if (event) {
    return [
      {
        description: `Event participation — ${event.title}`,
        detail: `${formatEventDate(event.start_date, event.end_date)} · ${event.city}, ${event.country} · ${PRICING_TRACK_LABELS[pricingTrackForCategory(event.category)]}`,
        quantity: 1,
        unitAmountCents: invoice.amount_cents,
        totalCents: invoice.amount_cents,
      },
    ];
  }
  return [
    {
      description: invoice.title,
      detail: "Brand event participation",
      quantity: 1,
      unitAmountCents: invoice.amount_cents,
      totalCents: invoice.amount_cents,
    },
  ];
}

async function nextDocumentNumber(series: "quote" | "invoice", year: number): Promise<{ number?: string; error?: string }> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("next_document_number", {
    p_series: series,
    p_year: year,
  });
  if (error || typeof data !== "number") {
    console.error("Failed to allocate document number:", error?.message);
    return { error: "Could not allocate the next document number." };
  }
  const prefix = series === "invoice" ? "PDT-INV" : "PDT-Q";
  return { number: `${prefix}-${year}-${String(data).padStart(4, "0")}` };
}

function renderPdf({
  documentType,
  documentNumber,
  seller,
  buyer,
  bank,
  lineItems,
  issueDate,
  dueOrValidDate,
  taxNotes,
}: {
  documentType: "quote" | "invoice";
  documentNumber: string;
  seller: SellerSnapshot;
  buyer: BuyerSnapshot;
  bank: BankSnapshot;
  lineItems: InvoiceLineItem[];
  issueDate: string;
  dueOrValidDate: string;
  taxNotes: string;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 46,
      bufferPages: true,
      info: {
        Title: `${documentType === "invoice" ? "Invoice" : "Quote"} ${documentNumber}`,
        Author: seller.legalName || "Pickleball Demo Tour",
        Subject: "Event participation",
      },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pageWidth = doc.page.width;
    const contentWidth = pageWidth - 92;
    const total = lineItems.reduce((sum, item) => sum + item.totalCents, 0);

    const header = () => {
      doc.rect(0, 0, pageWidth, 3).fill(BRAND);
      doc.image(Buffer.from(INVOICE_LOGO_PNG_BASE64, "base64"), 46, 32, { height: 48 });
      doc.font("Helvetica-Bold").fontSize(documentType === "invoice" ? 26 : 28).fillColor(NAVY).text(documentType === "invoice" ? "INVOICE" : "QUOTE", pageWidth - 250, 32, { width: 204, align: "right" });
      doc.font("Helvetica").fontSize(10).fillColor(MUTED).text(documentNumber, pageWidth - 250, 68, { width: 204, align: "right" });
      doc.moveTo(46, 104).lineTo(pageWidth - 46, 104).strokeColor(LINE).lineWidth(0.8).stroke();
      doc.fillColor(NAVY);
    };

    const footer = () => {
      const range = doc.bufferedPageRange();
      if (range.count <= 1) return;
      for (let index = 0; index < range.count; index += 1) {
        doc.switchToPage(index);
        const oldBottomMargin = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;
        const bottom = doc.page.height - 30;
        doc.fillColor(MUTED).font("Helvetica").fontSize(7.5).text(`Page ${index + 1} of ${range.count}`, pageWidth - 130, bottom, { width: 84, align: "right", lineBreak: false });
        doc.page.margins.bottom = oldBottomMargin;
      }
    };

    header();
    let y = 132;

    // Meta bar
    doc.roundedRect(46, y, contentWidth, 50, 8).fill(ICE);
    const metaY = y + 14;
    const metaCols = [
      ["Issue date", formatPdfDate(issueDate)],
      [documentType === "invoice" ? "Paid on" : "Valid until", formatPdfDate(dueOrValidDate)],
      ["Currency", "EUR (€)"],
    ];
    metaCols.forEach(([label, value], index) => {
      const x = 58 + index * (contentWidth / 3);
      doc.fillColor(MUTED).font("Helvetica-Bold").fontSize(7.5).text(label.toUpperCase(), x, metaY, { width: contentWidth / 3 - 12 });
      doc.fillColor(NAVY).font("Helvetica").fontSize(10).text(value, x, metaY + 14, { width: contentWidth / 3 - 12 });
    });
    y += 68;

    // Address blocks
    const boxWidth = (contentWidth - 14) / 2;
    const sellerLines = [
      seller.legalName,
      seller.tradingName && seller.tradingName !== seller.legalName ? seller.tradingName : "",
      ...seller.addressLines,
      seller.cityLine,
      seller.country,
      seller.vatNumber ? `VAT: ${seller.vatNumber}` : "",
      seller.registrationNumber ? `Reg. no.: ${seller.registrationNumber}` : "",
      seller.email,
      seller.phone,
      seller.whatsapp ? `WhatsApp: ${seller.whatsapp}` : "",
    ].filter(Boolean);
    const buyerLines = [
      buyer.name,
      ...buyer.addressLines,
      buyer.cityLine,
      buyer.country,
      buyer.vatNumber ? `VAT: ${buyer.vatNumber}` : "",
      buyer.contactName ? `Contact: ${buyer.contactName}` : "",
      buyer.email,
    ].filter(Boolean);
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

    // Table header
    const cols = { description: 46, qty: 330, unit: 390, total: 450 };
    const drawTableHeader = () => {
      doc.rect(46, y, contentWidth, 26).fill(NAVY);
      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(8);
      doc.text("DESCRIPTION", cols.description + 8, y + 8, { width: 260, lineBreak: false });
      doc.text("QTY", cols.qty, y + 8, { width: 40, align: "right", lineBreak: false });
      doc.text("UNIT", cols.unit, y + 8, { width: 50, align: "right", lineBreak: false });
      doc.text("TOTAL", cols.total, y + 8, { width: 90, align: "right", lineBreak: false });
      y += 26;
    };
    drawTableHeader();

    doc.font("Helvetica").fontSize(9);
    for (const item of lineItems) {
      const descHeight = doc.heightOfString(item.description, { width: 260 });
      const detailHeight = item.detail ? doc.heightOfString(item.detail, { width: 260 }) : 0;
      const rowHeight = Math.max(32, descHeight + detailHeight + 16);
      if (y + rowHeight > doc.page.height - 150) {
        doc.addPage();
        header();
        y = 140;
        drawTableHeader();
        doc.font("Helvetica").fontSize(9);
      }
      doc.fillColor(NAVY).font("Helvetica-Bold").fontSize(9).text(item.description, cols.description + 8, y + 7, { width: 260 });
      if (item.detail) {
        doc.fillColor(MUTED).font("Helvetica").fontSize(7.8).text(item.detail, cols.description + 8, y + 7 + descHeight + 2, { width: 260 });
      }
      const amountY = y + 8;
      doc.fillColor(NAVY).font("Helvetica").fontSize(9);
      doc.text(String(item.quantity), cols.qty, amountY, { width: 40, align: "right" });
      doc.text(wrapMoney(item.unitAmountCents), cols.unit, amountY, { width: 50, align: "right" });
      doc.font("Helvetica-Bold").text(wrapMoney(item.totalCents), cols.total, amountY, { width: 90, align: "right" });
      y += rowHeight;
      doc.moveTo(46, y).lineTo(pageWidth - 46, y).strokeColor(LINE).lineWidth(0.6).stroke();
    }

    // Totals
    if (y + 130 > doc.page.height - 80) {
      doc.addPage();
      header();
      y = 140;
    }
    y += 12;
    const totalsX = 330;
    doc.fillColor(MUTED).font("Helvetica").fontSize(9).text("Subtotal", totalsX, y, { width: 100 });
    doc.fillColor(NAVY).font("Helvetica").fontSize(9).text(wrapMoney(total), totalsX + 100, y, { width: 117, align: "right" });
    y += 16;
    doc.moveTo(totalsX, y).lineTo(pageWidth - 46, y).strokeColor(LINE).lineWidth(0.8).stroke();
    y += 9;
    doc.fillColor(NAVY).font("Helvetica-Bold").fontSize(12).text("TOTAL", totalsX, y, { width: 100 });
    doc.fillColor(BRAND).font("Helvetica-Bold").fontSize(15).text(wrapMoney(total), totalsX + 90, y - 2, { width: 127, align: "right" });
    y += 30;

    // Payment & legal section
    const paymentLines = [
      `Account holder: ${bank.accountHolder}`,
      bank.bankName ? `Bank: ${bank.bankName}` : "",
      `IBAN: ${bank.iban}`,
      `BIC / SWIFT: ${bank.bic}`,
      `Payment reference: ${documentNumber}`,
    ].filter(Boolean);
    const noteLines = [
      bank.paymentInstructions,
      taxNotes,
    ].filter(Boolean);
    const paymentTextHeight = doc.heightOfString(paymentLines.join("\n"), { width: contentWidth - 30, lineGap: 2 });
    const noteTextHeight = doc.heightOfString(noteLines.join("\n\n"), { width: contentWidth - 30, lineGap: 2 });
    const boxHeight = 30 + paymentTextHeight + (noteLines.length ? 16 + noteTextHeight : 0);
    if (y + boxHeight > doc.page.height - 60) {
      doc.addPage();
      header();
      y = 140;
    }
    doc.roundedRect(46, y, contentWidth, boxHeight, 8).fillAndStroke(ICE, LINE);
    doc.fillColor(BRAND).font("Helvetica-Bold").fontSize(8).text("PAYMENT DETAILS", 60, y + 12, { lineBreak: false });
    doc.fillColor(NAVY).font("Helvetica").fontSize(8.5).text(paymentLines.join("\n"), 60, y + 27, { width: contentWidth - 28, lineGap: 2 });
    let noteY = y + 27 + paymentTextHeight + 8;
    if (noteLines.length) {
      doc.fillColor(MUTED).font("Helvetica").fontSize(8).text(noteLines.join("\n\n"), 60, noteY, { width: contentWidth - 28, lineGap: 2 });
      noteY += noteTextHeight;
    }
    y = noteY + 14;

    // Closing statement
    if (y + 34 > doc.page.height - 55) {
      doc.addPage();
      header();
      y = 140;
    }
    doc.fillColor(MUTED).font("Helvetica").fontSize(8).text(
      documentType === "invoice"
        ? "This invoice confirms the event participation described above. Please keep it for your records."
        : "This quote is not a tax invoice. The final invoice is issued once payment is confirmed.",
      46,
      y,
      { width: contentWidth, align: "center", lineGap: 2 },
    );

    footer();
    doc.end();
  });
}

export async function generateInvoicePdfForRecord(
  invoiceId: string,
  generatedByEmail: string | null,
): Promise<{ error?: string; documentType?: "quote" | "invoice"; number?: string }> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_invoices")
    .select("*, brands(*), events(*)")
    .eq("id", invoiceId)
    .maybeSingle();
  if (error || !data) return { error: "Invoice record not found." };
  const invoice = data as unknown as InvoiceDbRow;
  const brand = one(invoice.brands);
  const event = one(invoice.events);
  const documentType: "quote" | "invoice" =
    invoice.status === "paid" ||
    invoice.status === "partially_refunded" ||
    invoice.status === "refunded" ||
    invoice.status === "invoice_issued"
      ? "invoice"
      : "quote";
  const [settings, whatsappNumber] = await Promise.all([
    getInvoiceSettings(),
    getAdminWhatsAppNumber(),
  ]);
  const missingSeller = missingInvoiceSettings(settings);
  const missingBuyerFields = missingBuyer(brand);

  const issueDate = invoice.issue_date || todayString();
  const year = Number(issueDate.slice(0, 4)) || new Date().getFullYear();
  const missingParts = [
    ...(missingSeller.length ? [`Settings → Invoicing: ${missingSeller.join(", ")}`] : []),
    ...(missingBuyerFields.length ? [`Brand billing details: ${missingBuyerFields.join(", ")}`] : []),
  ];
  if (missingParts.length > 0) {
    const message = `Complete invoicing details before generating the PDF — ${missingParts.join("; ")}.`;
    await admin.from("brand_invoices").update({ document_error: message }).eq("id", invoice.id);
    return { error: message };
  }

  let quoteNumber = invoice.quote_number;
  let invoiceNumber = invoice.invoice_number;
  if (!quoteNumber) {
    const allocated = await nextDocumentNumber("quote", year);
    if (allocated.error) return { error: allocated.error };
    quoteNumber = allocated.number ?? null;
  }
  if (documentType === "invoice" && !invoiceNumber) {
    const allocated = await nextDocumentNumber("invoice", year);
    if (allocated.error) return { error: allocated.error };
    invoiceNumber = allocated.number ?? null;
  }
  if (!quoteNumber) {
    const message = "Could not allocate a document number.";
    await admin.from("brand_invoices").update({ document_error: message }).eq("id", invoice.id);
    return { error: message };
  }

  const seller = invoice.seller_snapshot
    ? { ...invoice.seller_snapshot, whatsapp: invoice.seller_snapshot.whatsapp || whatsappNumber }
    : sellerFromSettings(settings, whatsappNumber);
  const buyer = invoice.buyer_snapshot ?? buyerFromBrand(brand);
  const bank = invoice.bank_snapshot ?? bankFromSettings(settings);
  const lineItems = buildLineItems(invoice, event);
  const dueDate = documentType === "invoice"
    ? invoice.paid_at?.slice(0, 10) || issueDate
    : invoice.valid_until || addDays(issueDate, bank.quoteValidDays);
  const documentNumber = documentType === "invoice" ? (invoiceNumber as string) : quoteNumber;
  const taxNotes = invoice.tax_notes || bank.legalNotes;

  try {
    const pdf = await renderPdf({
      documentType,
      documentNumber,
      seller,
      buyer,
      bank,
      lineItems,
      issueDate,
      dueOrValidDate: dueDate,
      taxNotes,
    });
    const storagePath = `documents/${invoice.brand_id}/${invoice.id}/${documentType}-${documentNumber}.pdf`;
    const { error: uploadError } = await admin.storage
      .from("invoices")
      .upload(storagePath, pdf, { contentType: "application/pdf", upsert: true });
    if (uploadError) {
      await admin.from("brand_invoices").update({ document_error: `PDF upload failed: ${uploadError.message}` }).eq("id", invoice.id);
      return { error: "Could not store the generated PDF." };
    }
    const update: Record<string, unknown> = {
      document_type: documentType,
      quote_number: quoteNumber,
      invoice_number: documentType === "invoice" ? invoiceNumber : invoice.invoice_number,
      issue_date: issueDate,
      valid_until: documentType === "quote" ? dueDate : invoice.valid_until,
      seller_snapshot: seller,
      buyer_snapshot: buyer,
      bank_snapshot: bank,
      line_items: lineItems,
      tax_notes: taxNotes,
      document_error: null,
      generated_at: new Date().toISOString(),
      generated_by_email: generatedByEmail,
      updated_at: new Date().toISOString(),
    };
    if (documentType === "invoice") update.invoice_pdf_path = storagePath;
    else update.quote_pdf_path = storagePath;
    const { error: updateError } = await admin.from("brand_invoices").update(update).eq("id", invoice.id);
    if (updateError) return { error: "PDF generated but could not be saved to the invoice." };
    return { documentType, number: documentNumber };
  } catch (renderError) {
    console.error("Invoice PDF render failed:", renderError);
    await admin
      .from("brand_invoices")
      .update({ document_error: "Invoice PDF generation failed. Please try again." })
      .eq("id", invoice.id);
    return { error: "Invoice PDF generation failed. Please try again." };
  }
}

export async function sendInvoicePdfToBrand(
  invoiceId: string,
  context: AdminContext,
): Promise<{ error?: string }> {
  const adminCheck = createAdminClient();
  const { data: current } = await adminCheck.from("brand_invoices").select("status").eq("id", invoiceId).maybeSingle();
  if (!current) return { error: "Invoice not found." };
  if ((current as { status: string }).status === "cancelled") {
    return { error: "Cancelled or refunded invoices cannot be sent." };
  }
  const generated = await generateInvoicePdfForRecord(invoiceId, context.user.email ?? null);
  if (generated.error) return { error: generated.error };
  const admin = createAdminClient();
  const { data: invoice } = await admin
    .from("brand_invoices")
    .select("*, brands(*)")
    .eq("id", invoiceId)
    .maybeSingle();
  if (!invoice) return { error: "Invoice not found." };
  const row = invoice as unknown as InvoiceDbRow & { title: string; amount_cents: number };
  const brand = one(row.brands);
  const to = brand?.billing_email || brand?.contact_email || "";
  if (!to) return { error: "Brand has no billing or contact email." };
  const documentType: "quote" | "invoice" =
    row.status === "paid" ||
    row.status === "partially_refunded" ||
    row.status === "refunded" ||
    row.status === "invoice_issued"
      ? "invoice"
      : "quote";
  const path = documentType === "invoice" ? row.invoice_pdf_path : row.quote_pdf_path;
  const number = documentType === "invoice" ? row.invoice_number : row.quote_number;
  if (!path || !number) return { error: "Generate the PDF before sending." };
  const { data: file, error: downloadError } = await admin.storage.from("invoices").download(path);
  if (downloadError || !file) return { error: "Could not read the generated PDF." };
  const buffer = Buffer.from(await file.arrayBuffer());
  const attachmentPath = `outbound/${randomUUID()}/${number}.pdf`;
  const { error: attachUploadError } = await admin.storage
    .from(EMAIL_ATTACHMENT_BUCKET)
    .upload(attachmentPath, buffer, { contentType: "application/pdf", upsert: false });
  if (attachUploadError) return { error: "Could not prepare the invoice email attachment." };
  const signature = await resolveSignatureForContext(context);
  const locale = brand?.locale || "en";
  const { t } = await getEmailTranslator(locale);
  const subject = t(
    documentType === "invoice" ? "email.invoiceEmail.invoiceSubject" : "email.invoiceEmail.quoteSubject",
    { number },
  );
  const body = [
    t("email.greeting", { name: brand?.name ?? t("email.brand") }),
    t(
      documentType === "invoice" ? "email.invoiceEmail.invoiceBody" : "email.invoiceEmail.quoteBody",
      { number },
    ),
    t("email.invoiceEmail.total", { amount: money(row.amount_cents) }),
    t("email.invoiceEmail.signoff"),
  ].join("\n\n");
  const result = await sendAdminReplyEmail({
    to,
    subject,
    body,
    locale,
    contact: { source: "brand", id: row.brand_id },
    createdByEmail: context.user.email ?? null,
    signature,
    attachments: [
      {
        filename: `${number}.pdf`,
        contentType: "application/pdf",
        size: buffer.length,
        storagePath: attachmentPath,
        contentBase64: buffer.toString("base64"),
      },
    ],
  });
  if (!result.sent) {
    await admin.from("brand_invoices").update({ document_error: "Could not send the invoice email." }).eq("id", row.id);
    return { error: "Could not send the invoice email. Check Resend configuration." };
  }
  await admin
    .from("brand_invoices")
    .update({
      sent_at: new Date().toISOString(),
      status: row.status === "requested" ? "sent" : row.status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", row.id);
  return {};
}
