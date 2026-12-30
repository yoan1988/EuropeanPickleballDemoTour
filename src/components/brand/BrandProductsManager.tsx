"use client";

import { useState } from "react";
import Image from "next/image";
import { Ban, Pencil, Plus } from "lucide-react";
import BrandProductForm from "@/components/brand/BrandProductForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { revokeBrandDemoPaddle } from "@/actions/brand-portal";
import { richTextForDisplay } from "@/lib/rich-text";
import {
  PUBLIC_REVIEW_THRESHOLD,
  type ProductRatingSummary,
} from "@/lib/paddles";
import type { BrandProduct, BrandSubmission, DemoPaddle } from "@/lib/types";

export type ProductStatus =
  | "description_required"
  | "submission_pending"
  | "update_pending"
  | "revoke_pending"
  | "live";

export interface BrandProductManagerItem {
  demoPaddle: DemoPaddle;
  product: BrandProduct | null;
  status: ProductStatus;
  pendingSubmission: BrandSubmission | null;
  rejectedSubmission?: BrandSubmission | null;
}

const STATUS_META: Record<ProductStatus, { label: string; className: string }> = {
  description_required: {
    label: "Description required",
    className: "bg-amber-100 text-amber-800",
  },
  submission_pending: {
    label: "Submission pending",
    className: "bg-brand text-white",
  },
  update_pending: {
    label: "Update pending",
    className: "bg-amber-100 text-amber-800",
  },
  revoke_pending: {
    label: "Revocation pending",
    className: "bg-red-100 text-red-700",
  },
  live: {
    label: "Live",
    className: "bg-emerald-100 text-emerald-700",
  },
};

function payloadString(payload: Record<string, unknown> | undefined, key: string) {
  const value = payload?.[key];
  return typeof value === "string" ? value : "";
}

export default function BrandProductsManager({
  items,
  ratingSummaries = {},
}: {
  items: BrandProductManagerItem[];
  ratingSummaries?: Record<string, ProductRatingSummary>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const { demoPaddle, product, status, pendingSubmission } = item;
        const rejectedSubmission = item.rejectedSubmission ?? null;
        const isEditing = editingId === demoPaddle.id;
        const meta = STATUS_META[status];
        const pendingImages = pendingSubmission?.payload?.image_urls;
        const imageUrl =
          (Array.isArray(product?.image_urls) && product.image_urls[0]) ||
          product?.image_url ||
          (Array.isArray(pendingImages) &&
            typeof pendingImages[0] === "string" &&
            pendingImages[0]) ||
          payloadString(pendingSubmission?.payload, "image_url") ||
          null;
        const displayName =
          product?.name ||
          payloadString(pendingSubmission?.payload, "name") ||
          demoPaddle.model_name;
        const description =
          product?.description ||
          payloadString(pendingSubmission?.payload, "description") ||
          "";

        const canEdit = status !== "revoke_pending";
        const canRevoke =
          status === "description_required" || status === "live";
        const editLabel =
          status === "description_required"
            ? "Add details"
            : status === "submission_pending" || status === "update_pending"
              ? "Edit pending"
              : "Edit";

        return (
          <article
            key={demoPaddle.id}
            className={`rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5 ${status === "description_required" ? "needs-action" : ""}`}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl bg-ice sm:h-24 sm:w-36">
                <Image
                  src={imageUrl || "/images/pickleball-event-placeholder.svg"}
                  alt={displayName}
                  fill
                  sizes="144px"
                  className="object-contain p-2"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-2xl font-800 uppercase text-navy">
                    {displayName}
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${meta.className}`}
                  >
                    {meta.label}
                  </span>
                </div>
                <p className="mt-1 text-sm font-600 text-navy">
                  Demo model: {demoPaddle.model_name}
                </p>
                {description ? (
                  <div
                    className="rich-text mt-1 line-clamp-2 text-sm text-muted"
                    dangerouslySetInnerHTML={{
                      __html: richTextForDisplay(description),
                    }}
                  />
                ) : (
                  <p className="mt-1 text-sm text-muted">
                    Add the paddle description, specifications and image so it
                    can be published after admin approval.
                  </p>
                )}
                {product?.play_style && (
                  <p className="mt-1.5 text-xs font-700 uppercase tracking-[0.08em] text-brand-ink">
                    Playing style: {product.play_style === "all_court" ? "All-Court" : product.play_style === "power" ? "Power" : "Control"}
                  </p>
                )}
                {(() => {
                  const reviewCount = product ? ratingSummaries[product.id]?.reviewCount ?? 0 : 0;
                  return (
                    <div className="mt-3 rounded-xl border border-line bg-ice/50 px-3.5 py-2.5 text-xs">
                      <p className="font-700 text-navy">
                        Number of player reviews: {reviewCount}
                      </p>
                      <p className="mt-1 leading-relaxed text-muted">
                        {reviewCount >= PUBLIC_REVIEW_THRESHOLD
                          ? "Player ratings show on public pages as this paddle has received 10 or more reviews."
                          : reviewCount === 0
                            ? "Player ratings do not show on public pages yet — no player reviews received."
                            : `Player ratings do not show on public pages yet — ${reviewCount}/10 reviews received.`}
                      </p>
                    </div>
                  );
                })()}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditingId(isEditing ? null : demoPaddle.id)
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-navy px-3.5 text-sm font-600 text-white transition-colors hover:bg-navy"
                  >
                    {status === "description_required" ? (
                      <Plus size={15} />
                    ) : (
                      <Pencil size={15} />
                    )}
                    {isEditing ? "Close form" : editLabel}
                  </button>
                )}
                {canRevoke && (
                  <form action={revokeBrandDemoPaddle}>
                    <input
                      type="hidden"
                      name="demo_paddle_id"
                      value={demoPaddle.id}
                    />
                    <ConfirmSubmitButton
                      message={`Request revocation of "${demoPaddle.model_name}"? Once approved by admin, it will no longer be shown publicly or included in events.`}
                      ariaLabel={`Request revoke ${demoPaddle.model_name}`}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-red-200 px-3.5 text-sm font-600 text-red-600 transition-colors hover:bg-red-50"
                    >
                      <Ban size={15} />
                      Request revoke
                    </ConfirmSubmitButton>
                  </form>
                )}
              </div>
            </div>

            {isEditing && (
              <div className="mt-5 border-t border-line pt-5">
                <BrandProductForm
                  product={product}
                  demoPaddleId={demoPaddle.id}
                  demoModel={demoPaddle.model_name}
                  pendingSubmission={
                    status === "submission_pending" ||
                    status === "update_pending"
                      ? pendingSubmission
                      : null
                  }
                  rejectedSubmission={rejectedSubmission}
                  onCancel={() => setEditingId(null)}
                />
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
