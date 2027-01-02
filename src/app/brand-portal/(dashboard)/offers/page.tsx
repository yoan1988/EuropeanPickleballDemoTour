import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Pencil, Plus, Trash2 } from "lucide-react";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { deleteBrandOffer } from "@/actions/brand-portal";
import { requireBrand } from "@/lib/brand-auth";
import {
  getBrandOffers,
  getPendingSubmissions,
  payloadString,
} from "@/lib/brand-portal";
import { getBrandRejectedSubmissions } from "@/lib/brand-alerts";
import BrandRejectedNotice from "@/components/brand/BrandRejectedNotice";
import BrandToolkit from "@/components/brand/BrandToolkit";
import { formatShortDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Offers",
  robots: { index: false, follow: false },
};

export default async function BrandPortalOffersPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; pending?: string }>;
}) {
  const params = await searchParams;
  const { brand } = await requireBrand();
  const [offers, pending, rejected] = await Promise.all([
    getBrandOffers(brand.id),
    getPendingSubmissions(brand.id),
    getBrandRejectedSubmissions(brand.id),
  ]);
  const prelaunch = brand.portal_stage !== "live";
  const offerSubmissions = pending.filter((item) =>
    item.type.startsWith("offer_"),
  );
  const pendingCreates = offerSubmissions.filter(
    (item) => item.type === "offer_create",
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">
            Sales &amp; promotions
          </p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
            Offers &amp; codes
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Manage attribution codes, discount codes and perks for testers.
            Purchases are completed directly on your website - the tour never
            sells paddles or processes orders. Up to 3 codes per brand; only one
            public discount/perk offer can be active publicly at a time.
            Attribution codes are used in tester emails and stay hidden from
            the public brand page.
          </p>
        </div>
        <Link href="/brand-portal/offers/new" className="btn btn-primary btn-sm">
          <Plus size={16} />
          Add offer
        </Link>
      </div>

      <BrandToolkit page="offers" />

      {prelaunch && (
        <div className="rounded-xl border border-[#EBED00] bg-[#EBED00]/10 px-4 py-3 text-sm leading-relaxed text-navy">
          <strong className="font-700">Pre-launch:</strong> you can prepare offers now. They appear publicly only after your portal is live and the admin approves them.
        </div>
      )}

      <BrandRejectedNotice
        items={rejected.offers}
        actionNote="Update the offer and submit it again for admin approval."
      />

      {params.submitted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Request submitted for admin approval.
        </div>
      )}
      {params.pending && (
        <div className="rounded-xl border border-[#EBED00]/60 bg-[#EBED00]/10 px-4 py-3 text-sm text-navy">
          This offer already has a pending submission awaiting admin review.
        </div>
      )}

      {pendingCreates.length > 0 && (
        <section className="rounded-2xl border border-[#EBED00]/60 bg-[#EBED00]/10 p-5">
          <h2 className="font-display text-lg font-800 uppercase text-navy">
            Pending new offers
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-navy">
            {pendingCreates.map((submission) => (
              <li key={submission.id}>
                <span className="font-600">
                  {payloadString(submission.payload, "title")}
                </span>{" "}
                <span className="font-mono text-xs">
                  {payloadString(submission.payload, "code")}
                </span>{" "}
                <span className="text-xs uppercase tracking-wide text-navy">
                  - Pending admin approval
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {offers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-800 uppercase text-navy">
            No offers published yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Add an attribution code or a public discount/perk offer. Public
            offers appear on your brand page once approved; attribution codes
            are used in tester emails only.
          </p>
          <Link href="/brand-portal/offers/new" className="btn btn-primary btn-sm mt-5">
            <Plus size={16} />
            Add offer
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {offers.map((offer) => {
            const pendingChange = offerSubmissions.find(
              (item) =>
                item.target_id === offer.id &&
                (item.type === "offer_update" || item.type === "offer_delete"),
            );
            const rejectedChange = rejected.offers.find((item) => item.target_id === offer.id);
            return (
              <article
                key={offer.id}
                className="rounded-2xl border border-line bg-white p-5 shadow-soft"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-800 uppercase text-navy">
                        {offer.title}
                      </h2>
                      <span className="rounded-full bg-brand/10 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] text-navy">
                        {offer.code_type === "attribution" ? "Attribution" : offer.code_type === "perk" ? "Perk" : "Discount"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${
                          offer.active
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-ice text-muted"
                        }`}
                      >
                        {offer.active ? "Active" : "Inactive"}
                      </span>
                      {pendingChange && (
                        <span className="rounded-full bg-[#EBED00]/20 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] text-navy">
                          {pendingChange.type === "offer_delete"
                            ? "Deletion pending"
                            : "Changes pending"}
                        </span>
                      )}
                      {!pendingChange && rejectedChange && (
                        <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] text-red-700">
                          Rejected — edit again
                        </span>
                      )}
                    </div>
                    <p className="mt-2 inline-block rounded-lg bg-ice px-3 py-1 font-mono text-sm font-700 text-navy">
                      {offer.code}
                    </p>
                    <p className="mt-2 text-sm text-muted">
                      {offer.description || "No description provided."}
                    </p>
                    <p className="mt-2 text-xs text-muted">
                      {offer.expires_at
                        ? `Expires ${formatShortDate(offer.expires_at)}`
                        : "No expiry date"}
                    </p>
                  </div>
                  {!pendingChange && (
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/brand-portal/offers/${offer.id}`}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-navy px-3.5 text-sm font-600 text-white transition-colors hover:bg-navy"
                      >
                        <Pencil size={15} />
                        {rejectedChange ? "Edit rejected" : "Edit"}
                      </Link>
                      <form action={deleteBrandOffer}>
                        <input type="hidden" name="offer_id" value={offer.id} />
                        <ConfirmSubmitButton
                          message={`Request deletion of "${offer.title}"? Admin approval is required.`}
                          ariaLabel={`Delete ${offer.title}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-red-200 text-red-600 transition-colors hover:bg-red-50"
                        >
                          <Trash2 size={17} />
                        </ConfirmSubmitButton>
                      </form>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
