import { createAdminClient } from "@/lib/supabase/admin";

export interface CreditNote {
  id: string;
  credit_note_number: string;
  brand_id: string;
  event_id: string | null;
  invoice_id: string;
  amount_cents: number;
  currency: string;
  status: "pending" | "refunded" | "void";
  reason: string | null;
  issue_date: string;
  pdf_path: string | null;
  refunded_at: string | null;
  created_by_email: string | null;
  created_at: string;
  updated_at: string;
  brands?: { name: string; contact_email: string | null; billing_email?: string | null } | null;
  events?: { title: string } | null;
  brand_invoices?: { title: string; invoice_number: string | null; quote_number: string | null } | null;
}

const CREDIT_NOTE_SELECT =
  "*, brands(name, contact_email, billing_email, locale, legal_name, billing_address, billing_city, billing_postal_code, billing_country, vat_number, registration_number), events(title), brand_invoices(title, invoice_number, quote_number)";

export async function getBrandCreditNotes(brandId: string): Promise<CreditNote[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("credit_notes")
    .select(CREDIT_NOTE_SELECT)
    .eq("brand_id", brandId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load credit notes:", error.message);
    return [];
  }
  return (data ?? []) as CreditNote[];
}

export async function getAllCreditNotes(): Promise<CreditNote[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("credit_notes")
    .select(CREDIT_NOTE_SELECT)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load credit notes:", error.message);
    return [];
  }
  return (data ?? []) as CreditNote[];
}

export async function getCreditNotesForInvoices(invoiceIds: string[]): Promise<CreditNote[]> {
  if (invoiceIds.length === 0) return [];
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("credit_notes")
    .select(CREDIT_NOTE_SELECT)
    .in("invoice_id", invoiceIds)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load invoice credit notes:", error.message);
    return [];
  }
  return (data ?? []) as CreditNote[];
}
