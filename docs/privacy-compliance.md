# Privacy compliance working file

Internal working document — update when data flows, vendors or retention rules change.

## Data map

| Audience | Data | Purpose | Storage / processors | Retention |
| --- | --- | --- | --- | --- |
| Visitors | IP, user agent, device/browser, page views, approximate country, language preference | Security, aggregate traffic measurement (`Vercel Web Analytics`, loaded only after analytics consent) | Vercel, Supabase (if applicable) | Logs / analytics per provider retention; preference cookie 1 year |
| Players / testers | Name, email, phone, WhatsApp/WeChat/Zalo, country/region/city, selected brands/event, message, consent timestamp/version, hashed IP, user agent | Respond to enquiries, arrange demo testing, share with selected brand partners only with consent | Supabase; Resend for notifications | As needed for request/relationship; marketing consent until withdrawal |
| Clubs / organisers | Contact name, organisation, email/phone/messaging IDs, city/country/region, website, dates, participants, message, consent record, hashed IP, user agent | Plan and coordinate demo events | Supabase; Resend | As needed for event relationship and records |
| Brands / Brand Portal | Authorised rep contact details, login account, brand profile/assets, products, offers, event selections, shipping/stock, invoices/refunds/credit notes, email language | Operate Brand Portal, publish approved brand content, billing and event logistics | Supabase (DB, Auth, Storage), Resend, Vercel | Relationship + statutory tax/accounting period |
| Job applicants | Name, email, phone, country/city, Instagram/TikTok, plays pickleball, optional DUPR, cover note, optional CV | Recruitment | Supabase (DB + private `hiring` storage), Resend | Recruitment process + reasonable follow-up, then delete |
| Correspondence | Inbound/outbound emails, attachments, contact records | Communication and relationship management | Resend, Supabase | As needed for relationship/legal obligations |

## Processors / agreements

- Supabase — database, authentication, storage (region: `eu-west-1`, Dublin). Keep signed DPA / SCCs with vendor.
- Vercel — hosting, deployment, cookieless Web Analytics (functions region set to `dub1` to match Supabase). Keep DPA / SCCs with vendor.
- Resend — transactional email and inbound email processing. Keep DPA / SCCs with vendor.
- External links: WhatsApp, Instagram, TikTok, brand websites — governed by their own policies.

## Security measures currently in place

- Service-role Supabase access only from server code; public anon access to operational tables revoked.
- Private hiring CV bucket; signed URLs for invoice/refund PDFs and attachments.
- Admin and Brand Portal areas excluded from analytics and marked noindex/robots disallowed.
- Cloudflare/Vercel TLS, security headers on hosted platform.

## Data-subject request checklist

1. Log request date, requester identity and request type (access / correction / deletion / objection / portability).
2. Verify identity using the email address on record; avoid collecting extra documents.
3. Search `enquiries`, `testers`, `brand_users`/brand contacts, `job_applications`, email records and attachments.
4. Fulfil or explain legal exemption; remove CVs and attachments from Supabase Storage as well as DB rows where applicable.
5. For tester marketing consent withdrawal, stop sharing and notify the affected brand partner(s) where applicable.
6. Reply within the statutory deadline and record the outcome.

## Notes

- No advertising, profiling or automated decision-making.
- No sale of personal data; Vercel Analytics is cookieless and loaded only after analytics consent; GPC is honoured.
- Legal identity/address fields intentionally not published until real company details are supplied.
