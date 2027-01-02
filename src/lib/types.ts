import type { BrandAthlete } from "./athletes";
import type { PlayStyle, ProductRatingSummary } from "./paddles";

export type EventCategory = "TOURNAMENT" | "CLUB_DEMO";
export type EventStatus = "upcoming" | "completed" | "cancelled";
export type EnquiryType = "brand" | "club" | "player" | "other";
export type EnquiryStatus = "new" | "in_progress" | "done" | "archived";
export type EnquiryEntrySource = "website" | "admin" | "staff";
export type BrandPortalStage = "draft" | "prelaunch" | "live";

export interface Brand {
  id: string;
  slug?: string | null;
  name: string;
  description?: string | null;
  contact_email?: string | null;
  legal_name?: string | null;
  billing_address?: string | null;
  billing_city?: string | null;
  billing_postal_code?: string | null;
  billing_country?: string | null;
  vat_number?: string | null;
  registration_number?: string | null;
  billing_contact_name?: string | null;
  billing_email?: string | null;
  website_url: string | null;
  logo_url: string | null;
  locale?: string;
  schedule_category?: string;
  schedule_region?: string;
  schedule_country?: string;
  visible: boolean;
  sort_order: number;
  portal_stage?: BrandPortalStage;
  portal_opened_at?: string | null;
  launched_at?: string | null;
  source_enquiry_id?: string | null;
  athletes?: BrandAthlete[];
  created_at?: string;
  updated_at?: string;
}

export interface DemoPaddle {
  id: string;
  brand_id: string;
  model_name: string;
  created_at?: string;
  revoked_at?: string | null;
  used?: boolean;
}

export interface BrandProduct {
  id: string;
  brand_id: string;
  demo_paddle_id: string | null;
  name: string;
  description: string | null;
  specs: string | null;
  technologies: string | null;
  features: string | null;
  image_url: string | null;
  image_urls?: string[];
  specifications?: Record<string, string> | null;
  product_url: string | null;
  play_style?: PlayStyle | null;
  created_at?: string;
  updated_at?: string;
}

export interface BrandOffer {
  id: string;
  brand_id: string;
  title: string;
  code: string;
  code_type: "attribution" | "discount" | "perk";
  description: string | null;
  expires_at: string | null;
  active: boolean;
  created_at?: string;
  updated_at?: string;
}

export type SubmissionType =
  | "profile"
  | "product_create"
  | "product_update"
  | "product_delete"
  | "offer_create"
  | "offer_update"
  | "offer_delete"
  | "athletes";

export interface BrandSubmission {
  id: string;
  brand_id: string;
  type: SubmissionType;
  target_id: string | null;
  payload: Record<string, unknown>;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  rejection_reason?: string | null;
  reviewed_by_email?: string | null;
  created_at: string;
  reviewed_at: string | null;
  brands?: { name: string } | null;
}

export interface EventRow {
  id: string;
  title: string;
  city: string;
  country: string;
  venue: string | null;
  region: string;
  start_date: string;
  end_date: string | null;
  category: EventCategory;
  description: string | null;
  image_url: string | null;
  external_url: string | null;
  status: EventStatus;
  sort_order: number;
  estimated_players?: number | null;
  price_cents?: number | null;
  pricing_track?: "tournament_demo" | "club_demo" | null;
  currency?: string | null;
  manager_staff_id?: string | null;
  budget_cents?: number;
  financial_status?: "pending" | "cleared" | "blocked" | null;
  settlement_status?: "pending" | "ready" | "paid" | null;
  settlement_paid_at?: string | null;
  staff_payout_amount_cents?: number | null;
  company_share_cents?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface EventProductSummary {
  id: string;
  name: string;
  brand_id?: string;
}

export interface ShippingLocation {
  id: string;
  label: string;
  region_code: string;
  country_code?: string | null;
  applies_to_country: string | null;
  recipient_name: string | null;
  phone: string | null;
  email: string | null;
  address_line1: string;
  address_line2: string | null;
  postal_code: string | null;
  city: string;
  address_country: string;
  instructions: string | null;
  active: boolean;
  manager_staff_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface EventWithBrands extends EventRow {
  brands: Brand[];
  demoProducts: EventProductSummary[];
  shipping_location?: ShippingLocation | null;
  shipping_coverage?: string | null;
  stock_received?: boolean;
}

export interface Enquiry {
  id: string;
  type: EnquiryType;
  contact_name: string;
  email: string;
  phone?: string | null;
  whatsapp?: string | null;
  wechat?: string | null;
  zalo?: string | null;
  organization: string | null;
  role_title?: string | null;
  country: string | null;
  city: string | null;
  region?: string | null;
  estimated_participants?: number | null;
  next_action_date?: string | null;
  next_action_time?: string | null;
  assigned_staff_id?: string | null;
  assigned_at?: string | null;
  website: string | null;
  instagram: string | null;
  tiktok?: string | null;
  preferred_dates: string | null;
  message: string;
  status: EnquiryStatus;
  locale?: string;
  entry_source?: EnquiryEntrySource;
  created_by_email?: string | null;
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
  tiktokUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  footerDescription: string;
  footerCopyright: string;
}

export interface BrandFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: boolean;
  brandId?: string;
  portalError?: string;
  portal?: {
    email: string;
    password?: string;
    link: string;
    emailSent: boolean;
    created: boolean;
  };
}

export interface BrandPortalState {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: boolean;
  message?: string;
}

export interface ProductFormOption {
  id: string;
  brand_id: string;
  name: string;
  brand_name: string;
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

export interface TesterEventOption {
  id: string;
  title: string;
  start_date: string;
  city: string;
  country: string;
  region?: string | null;
  status?: string | null;
}

export interface Tester {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  country: string;
  region?: string | null;
  city: string;
  brand_ids: string[];
  event_id: string | null;
  locale?: string;
  consent_marketing: boolean;
  consent_at?: string | null;
  consent_version?: string | null;
  created_at: string;
  events?: TesterEventOption | null;
}

export interface TesterFormState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
}

export interface BrandPasswordState {
  error?: string;
  success?: boolean;
  message?: string;
  email?: string;
  password?: string;
  stage?: BrandPortalStage;
}

export interface CatalogProduct {
  id: string;
  brand_id: string;
  name: string;
  description: string | null;
  specs: string | null;
  technologies: string | null;
  features: string | null;
  image_url: string | null;
  image_urls: string[];
  specifications: Record<string, string>;
  product_url: string | null;
  play_style: PlayStyle | null;
  ratings: ProductRatingSummary;
  brand_name: string;
  brand_website: string | null;
}

export interface AdminPaddleRecord extends CatalogProduct {
  demo_paddle_id: string | null;
  updated_at?: string;
}

export interface CatalogOffer {
  id: string;
  brand_id: string;
  title: string;
  code: string;
  description: string | null;
  expires_at: string | null;
}

export interface BrandEventRequest {
  id: string;
  brand_id: string;
  event_id: string;
  status: "requested" | "invoiced" | "paid" | "cancelled";
  created_at: string;
  brands?: { name: string; contact_email: string | null } | null;
  events?: {
    title: string;
    city: string;
    country: string;
    start_date: string;
  } | null;
}

export interface BrandInvoice {
  id: string;
  brand_id: string;
  invoice_type: "event";
  event_id: string | null;
  title: string;
  amount_cents: number;
  status: "requested" | "sent" | "paid" | "partially_refunded" | "refunded" | "cancelled";
  refunded_amount_cents?: number | null;
  invoice_pdf_path: string | null;
  quote_pdf_path?: string | null;
  document_type?: "quote" | "invoice";
  quote_number?: string | null;
  invoice_number?: string | null;
  issue_date?: string | null;
  valid_until?: string | null;
  sent_at?: string | null;
  generated_at?: string | null;
  document_error?: string | null;
  created_at: string;
  updated_at: string;
  paid_at: string | null;
  brands?: { name: string; contact_email: string | null; billing_email?: string | null; billing_address?: string | null; billing_city?: string | null; billing_country?: string | null; legal_name?: string | null } | null;
  events?: {
    title: string;
    city: string;
    country: string;
    start_date: string;
  } | null;
}

export interface BrandRefund {
  id: string;
  refund_number: string;
  invoice_id: string;
  brand_id: string;
  event_id: string | null;
  amount_cents: number;
  currency: string;
  status: "pending" | "refunded";
  reason: string | null;
  issue_date: string;
  refunded_at: string | null;
  pdf_path: string | null;
  created_at: string;
  updated_at: string;
  brands?: { name: string; contact_email: string | null; billing_email?: string | null } | null;
  events?: { title: string; city: string; country: string; start_date: string } | null;
  brand_invoices?: { quote_number: string | null; invoice_number: string | null; paid_at: string | null; amount_cents: number } | null;
}

export type EmailContactSource = "enquiry" | "tester" | "brand";
export type EmailDirection = "inbound" | "outbound";

export interface EmailMessage {
  id: string;
  direction: EmailDirection;
  status: string;
  resend_email_id: string | null;
  message_id: string | null;
  thread_id?: string | null;
  in_reply_to?: string | null;
  references_header?: string | null;
  message_id_header?: string | null;
  from_email: string;
  from_name: string | null;
  to_emails: string[];
  subject: string;
  body_text: string | null;
  body_html: string | null;
  error: string | null;
  contact_source: EmailContactSource | null;
  contact_id: string | null;
  assigned_staff_id: string | null;
  assigned_at: string | null;
  handled_at?: string | null;
  handled_by_email?: string | null;
  created_by_email: string | null;
  created_at: string;
}

export interface EmailAttachment {
  id: string;
  email_message_id: string;
  direction: "inbound" | "outbound";
  resend_attachment_id: string | null;
  filename: string;
  content_type: string | null;
  size_bytes: number | null;
  storage_path: string | null;
  fetch_error: string | null;
  created_at: string;
}

export type NetworkManagerStatus = "draft" | "published" | "archived";
export type NetworkCountryStatus = "coming_soon" | "recruiting";

export interface NetworkManager {
  id: string;
  full_name: string;
  country_code: string;
  role_title: string;
  bio: string;
  photo_url: string | null;
  status: NetworkManagerStatus;
  is_featured: boolean;
  display_order: number;
  published_at: string | null;
  consent_confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NetworkCountry {
  country_code: string;
  status: NetworkCountryStatus;
  display_order: number;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface NetworkManagerFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: boolean;
  managerId?: string;
}

export interface PublicNetworkManager {
  id: string;
  full_name: string;
  country_code: string;
  country_name: string;
  role_title: string;
  bio: string;
  photo_url: string;
  is_featured: boolean;
}

export interface PublicNetworkCountry {
  country_code: string;
  country_name: string;
  status: "active" | "coming_soon" | "recruiting";
  manager_id: string | null;
}

export interface PublicNetworkData {
  managers: PublicNetworkManager[];
  countries: PublicNetworkCountry[];
  activeCount: number;
  countriesCovered: number;
  soonCount: number;
  lastUpdated: string | null;
}

export interface StaffPublicProfile {
  staff_id: string;
  public_name: string;
  bio: string;
  photo_url: string | null;
  is_published: boolean;
  is_featured: boolean;
  display_order: number;
  consent_confirmed_at: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StaffPublicProfileFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: boolean;
  message?: string;
}
