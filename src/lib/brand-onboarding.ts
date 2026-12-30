import type { Brand, BrandPortalStage } from "@/lib/types";
import { isEmail } from "@/lib/validation";

export interface BrandReadiness {
  hasContactEmail: boolean;
  hasLogo: boolean;
  hasDescription: boolean;
  billingComplete: boolean;
  canOpenPortal: boolean;
}

export function getBrandReadiness(
  brand: Pick<
    Brand,
    | "contact_email"
    | "logo_url"
    | "description"
    | "legal_name"
    | "billing_address"
    | "billing_city"
    | "billing_country"
  >,
): BrandReadiness {
  const hasContactEmail = Boolean(
    brand.contact_email && isEmail(brand.contact_email.trim().toLowerCase()),
  );
  const hasLogo = Boolean(brand.logo_url);
  const hasDescription = (brand.description ?? "").trim().length >= 10;
  const billingComplete = Boolean(
    (brand.legal_name ?? "").trim().length >= 2 &&
      (brand.billing_address ?? "").trim().length >= 2 &&
      (brand.billing_city ?? "").trim().length >= 2 &&
      (brand.billing_country ?? "").trim().length >= 2,
  );
  return {
    hasContactEmail,
    hasLogo,
    hasDescription,
    billingComplete,
    canOpenPortal: hasContactEmail && hasLogo && hasDescription,
  };
}

export function brandPortalStageLabel(stage: BrandPortalStage | null | undefined): string {
  if (stage === "prelaunch") return "Pre-launch";
  if (stage === "live") return "Live";
  return "Draft";
}
