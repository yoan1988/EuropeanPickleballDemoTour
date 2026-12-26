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

export interface InvoiceSettingsWrite {
  legal_name: string | null;
  trading_name: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
  vat_number: string | null;
  registration_number: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  website: string | null;
  bank_account_holder: string | null;
  bank_name: string | null;
  iban: string | null;
  bic: string | null;
  quote_valid_days: number;
  legal_notes: string | null;
  payment_instructions: string | null;
  updated_at: string;
  updated_by_email: string | null;
}

export function buildInvoiceSettingsWrite(
  read: (key: string) => string,
  emailValid: (email: string) => boolean,
  updatedByEmail: string | null,
  now = new Date().toISOString(),
): { error?: string; write?: InvoiceSettingsWrite } {
  const text = (key: string, max = 300) => read(key).trim().slice(0, max);
  const email = text("contact_email", 320).toLowerCase();
  if (email && !emailValid(email)) return { error: "Enter a valid contact email." };
  const validDays = Number(text("quote_valid_days", 10));
  if (!Number.isInteger(validDays) || validDays < 1 || validDays > 365) {
    return { error: "Quote validity must be between 1 and 365 days." };
  }
  return {
    write: {
      legal_name: text("legal_name", 200) || null,
      trading_name: text("trading_name", 200) || null,
      address_line1: text("address_line1", 200) || null,
      address_line2: text("address_line2", 200) || null,
      city: text("city", 120) || null,
      postal_code: text("postal_code", 40) || null,
      country: text("country", 120) || null,
      vat_number: text("vat_number", 80) || null,
      registration_number: text("registration_number", 80) || null,
      contact_email: email || null,
      contact_phone: text("contact_phone", 60) || null,
      website: text("website", 300) || null,
      bank_account_holder: text("bank_account_holder", 160) || null,
      bank_name: text("bank_name", 160) || null,
      iban: text("iban", 80) || null,
      bic: text("bic", 40) || null,
      quote_valid_days: validDays,
      legal_notes: text("legal_notes", 2000) || null,
      payment_instructions: text("payment_instructions", 2000) || null,
      updated_at: now,
      updated_by_email: updatedByEmail,
    },
  };
}
