import Link from "next/link";
import { ChevronDown, Lightbulb } from "lucide-react";

export type BrandToolkitPage =
  | "brand"
  | "paddles"
  | "offers"
  | "schedule"
  | "testers"
  | "billing"
  | "how-it-works";

const TOOLKITS: Record<
  BrandToolkitPage,
  {
    title: string;
    intro: string;
    tips: string[];
    links?: { label: string; href: string }[];
  }
> = {
  brand: {
    title: "Brand page toolkit",
    intro: "Everything you submit here is reviewed by the tour team before it appears publicly.",
    tips: [
      "Upload a clear logo on a white or transparent background (JPG, PNG, WebP or GIF, max 5 MB).",
      "Write a short description (2–4 sentences) explaining who you are and what makes your paddles different.",
      "Add your website so players can learn more and buy directly from you.",
      "You can update these details at any time; approved changes usually appear after admin review.",
    ],
    links: [{ label: "View public participating brands", href: "/en/brands" }],
  },
  paddles: {
    title: "Paddles toolkit",
    intro: "Only demo paddles received by the tour for your brand can be published.",
    tips: [
      "Complete every model: name, play style, 400-character description, specifications and product URL.",
      "Add up to 8 clear product images; the first image is used as the main visual.",
      "Submit each paddle for admin approval. Approved content appears on your public page and in the paddle comparison.",
      "Player ratings appear publicly only after a model receives at least 10 reviews.",
    ],
  },
  offers: {
    title: "Offers toolkit",
    intro: "Drive testers to your website with a clear discount code or launch offer.",
    tips: [
      "Add up to 3 offers; only one can be active publicly at a time.",
      "Use a short title, a memorable code and an expiry date so players know when it ends.",
      "Players redeem offers directly on your website — the tour never processes orders or takes sales commissions.",
      "New and edited offers are reviewed by admin before they go live.",
    ],
  },
  schedule: {
    title: "Schedule toolkit",
    intro: "Choose the tour stops where you want your demo paddles in front of players.",
    tips: [
      "Browse events by country and open an event to see its receiving hub, player estimate and participation fee.",
      "Demo paddles must be sent separately to each country where you want events and received at that country's hub before selecting an event.",
      "A selection is locked once requested so the tour team can plan the demo collection.",
      "Participation is confirmed only after payment is confirmed by the tour team.",
    ],
  },
  testers: {
    title: "Testers toolkit",
    intro: "Understand who tested your paddles, which models performed and who bought.",
    tips: [
      "Only players who tested at least one of your paddles are listed. Counts update after live events.",
      "Click “Made a purchase” when a player buys to track your buyer conversion.",
      "Use the model filter and export CSV or PDF reports for your own follow-up.",
      "Review counts show on the dashboard; public scores need at least 10 reviews per model.",
    ],
  },
  billing: {
    title: "Billing toolkit",
    intro: "Simple pay-per-event model: no subscription and no sales commission.",
    tips: [
      "Complete legal name, billing address, city and country in your Brand page before requesting an invoice.",
      "Select events in Schedule first; demo paddles must be received at the hub for each selected event's country before requesting an invoice.",
      "The tour team generates your quote PDF; payment details are shown on the document.",
      "Once payment is confirmed, your participation is validated and locked in.",
    ],
  },
  "how-it-works": {
    title: "Playbook quick links",
    intro: "Jump to the page you need or follow the steps from demo paddles to paid participation.",
    tips: [
      "Start with Brand page to make sure your public profile and logo are complete.",
      "Tour team receives your demo paddles, then Paddles lets you publish approved product details.",
      "Use Schedule to choose events, Billing to request your invoice, and Testers to follow results.",
      "Offers are optional but help turn demo testers into buyers on your own website.",
    ],
    links: [
      { label: "Brand page", href: "/brand-portal" },
      { label: "Paddles", href: "/brand-portal/products" },
      { label: "Schedule", href: "/brand-portal/schedule" },
      { label: "Billing", href: "/brand-portal/billing" },
    ],
  },
};

export default function BrandToolkit({ page }: { page: BrandToolkitPage }) {
  const content = TOOLKITS[page];
  return (
    <details className="group rounded-2xl border border-brand/25 bg-brand/5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-brand-ink">
            <Lightbulb size={17} />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-base font-800 uppercase leading-tight text-navy">
              {content.title}
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-muted">
              {content.intro}
            </span>
          </span>
        </span>
        <ChevronDown
          size={18}
          className="shrink-0 text-brand-ink transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="border-t border-brand/15 px-4 pb-4 pt-3">
        <ul className="space-y-2 text-sm leading-relaxed text-navy">
          {content.tips.map((tip) => (
            <li key={tip} className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-ink" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
        {content.links && content.links.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {content.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex items-center rounded-full border border-brand/25 bg-white px-3 py-1.5 text-xs font-700 text-navy transition-colors hover:border-brand hover:text-brand-ink"
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}
