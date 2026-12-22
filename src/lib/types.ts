export type EventCategory = "PPA" | "APP" | "OPEN" | "CLUB_DEMO";
export type EventStatus = "upcoming" | "completed";
export type EnquiryType = "brand" | "club" | "player";
export type EnquiryStatus = "new" | "read" | "contacted";

export interface Brand {
  id: string;
  name: string;
  website_url: string | null;
  logo_url: string | null;
  visible: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface EventRow {
  id: string;
  title: string;
  city: string;
  country: string;
  venue: string | null;
  start_date: string;
  end_date: string | null;
  category: EventCategory;
  description: string | null;
  image_url: string | null;
  external_url: string | null;
  status: EventStatus;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface EventWithBrands extends EventRow {
  brands: Brand[];
}

export interface Enquiry {
  id: string;
  type: EnquiryType;
  contact_name: string;
  email: string;
  organization: string | null;
  country: string | null;
  city: string | null;
  website: string | null;
  instagram: string | null;
  preferred_dates: string | null;
  message: string;
  status: EnquiryStatus;
  consent: boolean;
  consent_at: string | null;
  created_at: string;
}

export interface SiteSettings {
  whatsappNumber: string;
  contactEmail: string;
  notificationEmail: string;
  instagramPersonalUrl: string;
  instagramTourUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  footerDescription: string;
  footerCopyright: string;
}

export interface BrandFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

export interface EventFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

export interface SettingsFormState {
  success?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export interface EnquiryFormState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
}
