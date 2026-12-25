import { isEmail } from "@/lib/validation";

export const CONTACT_TYPES = ["brand", "club", "player", "other"] as const;

export interface ContactFormValues {
  type: string;
  contact_name: string;
  email: string;
  phone: string;
  whatsapp: string;
  wechat: string;
  zalo: string;
  organization: string;
  role_title: string;
  region: string;
  country: string;
  city: string;
  website: string;
  instagram: string;
  tiktok: string;
  preferred_dates: string;
  message: string;
  rawParticipants: string;
}

export function readContactFormValues(formData: FormData): ContactFormValues {
  const value = (key: string) => String(formData.get(key) ?? "").trim();
  return {
    type: value("type"),
    contact_name: value("contact_name"),
    email: value("email").toLowerCase(),
    phone: value("phone"),
    whatsapp: value("whatsapp"),
    wechat: value("wechat"),
    zalo: value("zalo"),
    organization: value("organization"),
    role_title: value("role_title"),
    region: value("region"),
    country: value("country"),
    city: value("city"),
    website: value("website"),
    instagram: value("instagram"),
    tiktok: value("tiktok"),
    preferred_dates: value("preferred_dates"),
    message: value("message"),
    rawParticipants: value("estimated_participants"),
  };
}

export function validateContactCore(
  values: ContactFormValues,
  regions: { code: string }[],
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!(CONTACT_TYPES as readonly string[]).includes(values.type)) {
    errors.type = "Select a contact type.";
  }
  if (values.contact_name.length < 2) errors.contact_name = "Contact name is required.";
  if (!isEmail(values.email)) errors.email = "Enter a valid email address.";
  if (values.region && !regions.some((region) => region.code === values.region)) {
    errors.region = "Select a valid region.";
  }
  return errors;
}

export function validateParticipants(
  type: string,
  rawParticipants: string,
): { value: number | null; error?: string } {
  if (type !== "club") return { value: null };
  const parsed = Number(rawParticipants);
  if (!Number.isInteger(parsed) || parsed < 10 || parsed > 100) {
    return { value: null, error: "Participant estimate must be between 10 and 100." };
  }
  return { value: parsed };
}
