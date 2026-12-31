import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import BrandProductsManager, {
  type BrandProductManagerItem,
} from "@/components/brand/BrandProductsManager";
import { requireBrand } from "@/lib/brand-auth";
import { getI18n } from "@/lib/i18n";
import {
  getAdminDemoPaddles,
  getBrandProducts,
  getPendingSubmissions,
} from "@/lib/brand-portal";
import { getBrandRejectedSubmissions } from "@/lib/brand-alerts";
import { getProductRatingSummaries } from "@/lib/paddles";
import BrandRejectedNotice from "@/components/brand/BrandRejectedNotice";
import BrandToolkit from "@/components/brand/BrandToolkit";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Paddles",
  robots: { index: false, follow: false },
};

export default async function BrandPortalProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; pending?: string }>;
}) {
  const params = await searchParams;
  const { brand } = await requireBrand();
  const { t } = await getI18n("en");
  const [demoPaddles, products, pending, rejected] = await Promise.all([
    getAdminDemoPaddles(brand.id),
    getBrandProducts(brand.id),
    getPendingSubmissions(brand.id),
    getBrandRejectedSubmissions(brand.id),
  ]);

  const prelaunch = brand.portal_stage !== "live";
  const ratingSummaries = await getProductRatingSummaries(products.map((product) => product.id));
  const items: BrandProductManagerItem[] = demoPaddles
    .filter((paddle) => !paddle.revoked_at)
    .map((paddle) => {
      const product =
        products.find((item) => item.demo_paddle_id === paddle.id) ?? null;
      const pendingRevoke = pending.find(
        (submission) =>
          submission.type === "product_delete" &&
          ((product && submission.target_id === product.id) ||
            submission.payload?.demo_paddle_id === paddle.id),
      );
      const pendingUpdate = product
        ? pending.find(
            (submission) =>
              submission.type === "product_update" &&
              submission.target_id === product.id,
          )
        : null;
      const pendingCreate = !product
        ? pending.find(
            (submission) =>
              submission.type === "product_create" &&
              submission.payload?.demo_paddle_id === paddle.id,
          )
        : null;
      const rejectedSubmission =
        rejected.products.find(
          (submission) =>
            (product &&
              submission.target_id === product.id &&
              (submission.type === "product_update" || submission.type === "product_create")) ||
            submission.payload?.demo_paddle_id === paddle.id,
        ) ?? null;

      if (pendingRevoke) {
        return {
          demoPaddle: paddle,
          product,
          status: "revoke_pending" as const,
          pendingSubmission: pendingRevoke,
          rejectedSubmission,
        };
      }
      if (pendingUpdate) {
        return {
          demoPaddle: paddle,
          product,
          status: "update_pending" as const,
          pendingSubmission: pendingUpdate,
          rejectedSubmission,
        };
      }
      if (pendingCreate) {
        return {
          demoPaddle: paddle,
          product: null,
          status: "submission_pending" as const,
          pendingSubmission: pendingCreate,
          rejectedSubmission,
        };
      }
      if (product) {
        return {
          demoPaddle: paddle,
          product,
          status: "live" as const,
          pendingSubmission: null,
          rejectedSubmission,
        };
      }
      return {
        demoPaddle: paddle,
        product: null,
        status: "description_required" as const,
        pendingSubmission: null,
        rejectedSubmission,
      };
    });

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">
          Product management
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          Paddles
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Only paddles sent by {brand.name} to the tour for demo are listed
          here. Add the missing details, edit submitted info or request a model
          revocation. Every change is reviewed by admin before publication.
        </p>
      </div>

      <BrandToolkit page="paddles" />

      <BrandRejectedNotice
        items={rejected.products}
        actionNote="Update the paddle details and submit them again for admin approval."
      />

      <div className="flex items-start gap-3 rounded-xl border border-brand/25 bg-brand/5 px-4 py-3 text-sm leading-relaxed text-navy">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-ink text-white">
          <CheckCircle2 size={13} />
        </span>
        <p>
          <strong className="font-700">{t("brandPortal.regionalPaddlesTitle")}</strong>{" "}
          {t("brandPortal.regionalPaddlesNote")}
        </p>
      </div>

      {params.submitted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Request submitted for admin approval.
        </div>
      )}
      {params.pending && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          A request is already pending admin review for this model.
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-800 uppercase text-navy">
            {prelaunch ? "Paddles are being prepared" : "No demo paddles registered"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {prelaunch
              ? "Pre-launch: when your demo paddles arrive at a country receiving hub, the team registers each model here so you can complete its product page and unlock events in that country."
              : "The tour team registers each paddle received for demo before it can be listed here. Contact the tour admin if a paddle is missing."}
          </p>
        </div>
      ) : (
        <BrandProductsManager items={items} ratingSummaries={Object.fromEntries(ratingSummaries)} />
      )}
    </div>
  );
}
