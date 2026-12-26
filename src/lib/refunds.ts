import { createAdminClient } from "@/lib/supabase/admin";
import type { BrandRefund } from "@/lib/types";

const REFUND_SELECT =
  "*, brands(name, contact_email, billing_email, locale, legal_name, billing_address, billing_city, billing_postal_code, billing_country, vat_number, registration_number), events(title, city, country, start_date), brand_invoices(quote_number, invoice_number, paid_at, amount_cents, title)";

export async function getBrandRefunds(brandId: string): Promise<BrandRefund[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_refunds")
    .select(REFUND_SELECT)
    .eq("brand_id", brandId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load brand refunds:", error.message);
    return [];
  }
  return (data ?? []) as BrandRefund[];
}

export async function getAllRefunds(): Promise<BrandRefund[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("brand_refunds")
    .select(REFUND_SELECT)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load refunds:", error.message);
    return [];
  }
  return (data ?? []) as BrandRefund[];
}
