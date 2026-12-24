export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.pickleballdemotour.com";

export const CONTACT_EMAIL = "hello@pickleballdemotour.com";

export const EMAIL_FROM =
  process.env.RESEND_FROM_EMAIL ||
  `Pickleball Demo Tour <${CONTACT_EMAIL}>`;
