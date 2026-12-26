import { createAdminClient } from "@/lib/supabase/admin";

export interface InvoiceSettings {
  legalName: string;
  tradingName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postalCode: string;
  country: string;
  vatNumber: string;
  registrationNumber: string;
  contactEmail: string;
  contactPhone: string;
  website: string;
  bankAccountHolder: string;
  bankName: string;
  iban: string;
  bic: string;
  quoteValidDays: number;
  legalNotes: string;
  paymentInstructions: string;
}

const FIELD_MAP: Record<string, keyof InvoiceSettings> = {
  legal_name: "legalName",
  trading_name: "tradingName",
  address_line1: "addressLine1",
  address_line2: "addressLine2",
  city: "city",
  postal_code: "postalCode",
  country: "country",
  vat_number: "vatNumber",
  registration_number: "registrationNumber",
  contact_email: "contactEmail",
  contact_phone: "contactPhone",
  website: "website",
  bank_account_holder: "bankAccountHolder",
  bank_name: "bankName",
  iban: "iban",
  bic: "bic",
  quote_valid_days: "quoteValidDays",
  legal_notes: "legalNotes",
  payment_instructions: "paymentInstructions",
};

export const EMPTY_INVOICE_SETTINGS: InvoiceSettings = {
  legalName: "",
  tradingName: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  postalCode: "",
  country: "",
  vatNumber: "",
  registrationNumber: "",
  contactEmail: "hello@pickleballdemotour.com",
  contactPhone: "",
  website: "https://www.pickleballdemotour.com",
  bankAccountHolder: "",
  bankName: "",
  iban: "",
  bic: "",
  quoteValidDays: 30,
  legalNotes: "",
  paymentInstructions: "",
};

export async function getInvoiceSettings(): Promise<InvoiceSettings> {
  const admin = createAdminClient();
  const { data } = await admin.from("invoice_settings").select("*").eq("id", 1).maybeSingle();
  const settings: InvoiceSettings = { ...EMPTY_INVOICE_SETTINGS };
  if (data) {
    const row = data as Record<string, unknown>;
    for (const [column, key] of Object.entries(FIELD_MAP)) {
      if (key === "quoteValidDays") continue;
      const value = row[column];
      if (typeof value === "string" && value.trim()) {
        (settings[key] as string) = value.trim();
      }
    }
    settings.quoteValidDays = Number(row.quote_valid_days ?? 30) || 30;
  }
  return settings;
}

export function missingInvoiceSettings(settings: InvoiceSettings): string[] {
  const missing: string[] = [];
  if (!settings.legalName) missing.push("Legal entity name");
  if (!settings.addressLine1) missing.push("Street address");
  if (!settings.city) missing.push("City");
  if (!settings.country) missing.push("Country");
  if (!settings.bankAccountHolder) missing.push("Bank account holder");
  if (!settings.iban) missing.push("IBAN");
  if (!settings.bic) missing.push("BIC / SWIFT");
  return missing;
}

export function missingCommissionRecipientSettings(settings: InvoiceSettings): string[] {
  const missing: string[] = [];
  if (!settings.legalName) missing.push("Legal entity name");
  if (!settings.addressLine1) missing.push("Street address");
  if (!settings.city) missing.push("City");
  if (!settings.country) missing.push("Country");
  return missing;
}
