import type { Metadata } from "next";
import { Check } from "lucide-react";
import BrandHowItWorksSteps from "@/components/brand/BrandHowItWorksSteps";
import { getI18n } from "@/lib/i18n";
import { getEventPricingData } from "@/lib/event-pricing";
import { formatEuros } from "@/lib/pricing";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "How it works",
  robots: { index: false, follow: false },
};

export default async function BrandHowItWorksPage() {
  const { t } = await getI18n("en");
  const { rows: pricingRows } = await getEventPricingData();
  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">
          Brand guide
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          How it works
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted">
          Everything from sending demo paddles to joining events, invoicing and
          selling directly to players - explained from A to Z.
        </p>
      </div>

      <section className="rounded-2xl border border-brand/25 bg-brand/5 p-5 text-sm leading-relaxed text-navy sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          {t("brandPortal.regionalHowTitle")}
        </h2>
        <p className="mt-2 text-muted">{t("brandPortal.regionalHowNote")}</p>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-6 shadow-soft">
          <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand">
            For players
          </p>
          <h2 className="mt-2 font-display text-2xl font-800 uppercase text-navy">
            Test before buying
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Players discover your paddles on the tour, test your demo models at
            events and compare them on court. Purchases are then completed
            directly on your own website.
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-6 shadow-soft">
          <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand">
            For your brand
          </p>
          <h2 className="mt-2 font-display text-2xl font-800 uppercase text-navy">
            Turnkey demo presence
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            You send the demo paddles. The tour handles transportation, event
            setup, player demonstrations and brand exposure. No need to attend
            events or manage logistics on site.
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-6 shadow-soft">
          <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand">
            Sales model
          </p>
          <h2 className="mt-2 font-display text-2xl font-800 uppercase text-navy">
            No commissions
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            The platform never sells paddles, processes orders or takes
            commissions on sales. You only pay the fixed participation fee for
            each event. Orders, payments, shipping, returns and customer
            service stay with your brand.
          </p>
        </div>
      </section>

      <section>
        <span className="eyebrow">Step by step</span>
        <h2 className="display-section mt-2 text-3xl text-navy sm:text-4xl">
          From demo paddles to paid participation
        </h2>
        <BrandHowItWorksSteps />
      </section>

      <section>
        <span className="eyebrow">Pricing</span>
        <h2 className="display-section mt-2 text-3xl text-navy sm:text-4xl">
          Regional participation fees
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          Each event shows its exact participation fee in your Schedule. Tournament Demo pricing applies to PPA Tour, APP Tour and International Open events; Club Demo pricing applies to Club Demo events.
        </p>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <article className="rounded-2xl border border-line bg-white p-6 shadow-soft">
            <p className="font-display text-sm font-700 uppercase tracking-[0.12em] text-brand">
              What is included
            </p>
            <ul className="mt-4 space-y-2 text-sm text-navy">
              {[
                "Your registered demo paddles join the event collection.",
                "Tour team handles setup, demonstrations and exposure.",
                "Invoice requested from your Schedule billing section.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ball text-navy">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </article>
          <article className="rounded-2xl border border-line bg-white p-6 shadow-soft">
            <p className="font-display text-sm font-700 uppercase tracking-[0.12em] text-brand">
              Per-event fees by region
            </p>
            {pricingRows.length === 0 ? (
              <p className="mt-4 text-sm text-muted">Pricing will be published soon.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                    <tr>
                      <th className="py-2 pr-3">Region</th>
                      <th className="py-2 pr-3">Tournament Demo</th>
                      <th className="py-2">Club Demo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {pricingRows.map((row) => (
                      <tr key={row.regionCode}>
                        <td className="py-2.5 pr-3 font-600 text-navy">{row.regionName}</td>
                        <td className="py-2.5 pr-3 text-navy">
                          {row.tournamentCents !== null ? formatEuros(row.tournamentCents, row.currency) : "—"}
                        </td>
                        <td className="py-2.5 text-navy">
                          {row.clubCents !== null ? formatEuros(row.clubCents, row.currency) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">
          Invoicing &amp; payment flow
        </h2>
        <ol className="mt-4 grid gap-3 text-sm leading-relaxed text-muted sm:grid-cols-2 lg:grid-cols-4">
          <li className="rounded-xl bg-ice p-4">
            <strong className="block font-600 text-navy">1. Request</strong>
            Select events, then request the invoice in the Schedule billing section.
          </li>
          <li className="rounded-xl bg-ice p-4">
            <strong className="block font-600 text-navy">2. Admin uploads PDF</strong>
            The tour admin adds your PDF invoice. It becomes downloadable from
            your Schedule tab.
          </li>
          <li className="rounded-xl bg-ice p-4">
            <strong className="block font-600 text-navy">3. Payment</strong>
            Pay the invoice according to the details on the PDF and follow the
            invoice status in your portal.
          </li>
          <li className="rounded-xl bg-ice p-4">
            <strong className="block font-600 text-navy">4. Confirmed</strong>
            Once admin confirms payment, your participation is marked as paid
            and locked in.
          </li>
        </ol>
      </section>
    </div>
  );
}
