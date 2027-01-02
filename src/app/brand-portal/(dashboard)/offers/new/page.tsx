import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BrandOfferForm from "@/components/brand/BrandOfferForm";
import { requireBrand } from "@/lib/brand-auth";
import { getBrandRejectedSubmissions } from "@/lib/brand-alerts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Add offer",
  robots: { index: false, follow: false },
};

export default async function NewBrandOfferPage() {
  const { brand } = await requireBrand();
  const rejected = await getBrandRejectedSubmissions(brand.id);
  const rejectedCreate = rejected.offers.find((item) => item.type === "offer_create") ?? null;
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/brand-portal/offers"
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand"
        >
          <ArrowLeft size={16} />
          Back to offers
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">
          Add an offer
        </h1>
      </div>

      <div className="max-w-3xl rounded-2xl border border-line bg-white p-5 text-sm leading-relaxed text-muted shadow-soft sm:p-6">
        <p>
          At events, players interested in purchasing your paddles are directed
          to your own website to complete their orders. Add an attribution code
          for tester emails, or an optional public discount/perk offer, in the{" "}
          <Link href="/brand-portal/offers" className="font-600 text-brand underline underline-offset-2">
            Offers
          </Link>{" "}
          tab.
        </p>
        <p className="mt-4">
          The tour platform never sells paddles, processes orders or takes
          commissions on sales. You only pay a fixed participation fee per
          event, with no additional sales fees.
        </p>
        <p className="mt-4">
          Visit the{" "}
          <Link href="/brand-portal/schedule" className="font-600 text-brand underline underline-offset-2">
            Schedule
          </Link>{" "}
          to see upcoming events and select the ones you would like to
          participate in.
        </p>
        <p className="mt-4 text-xs">
          Use the links to <strong>Offers</strong> and{" "}
          <strong>Schedule</strong> to go directly to those sections of your
          portal or to the{" "}
          <Link href="/#schedule" target="_blank" className="font-600 text-brand underline underline-offset-2">
            event calendar
          </Link>
          .
        </p>
      </div>

      <BrandOfferForm rejectedSubmission={rejectedCreate} />
    </div>
  );
}
