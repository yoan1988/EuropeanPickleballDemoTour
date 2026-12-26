"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitBrandOffer } from "@/actions/brand-portal";
import type {
  BrandOffer,
  BrandPortalState,
  BrandSubmission,
} from "@/lib/types";

const initialState: BrandPortalState = {};

function FieldError({
  errors,
  name,
}: {
  errors?: Record<string, string>;
  name: string;
}) {
  if (!errors?.[name]) return null;
  return <p className="field-error">{errors[name]}</p>;
}

export default function BrandOfferForm({
  offer,
  pendingSubmission,
  rejectedSubmission,
}: {
  offer?: BrandOffer | null;
  pendingSubmission?: BrandSubmission | null;
  rejectedSubmission?: BrandSubmission | null;
}) {
  const [state, formAction, pending] = useActionState(
    submitBrandOffer,
    initialState,
  );
  const payload = pendingSubmission?.payload ?? rejectedSubmission?.payload ?? {};
  const pick = <T,>(key: string, fallback: T): T =>
    key in payload ? ((payload[key] as T) ?? fallback) : fallback;

  return (
    <form action={formAction} className="space-y-6">
      {offer?.id && <input type="hidden" name="offer_id" value={offer.id} />}
      {!pendingSubmission && rejectedSubmission && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <strong>Rejected changes loaded.</strong>{" "}
          {rejectedSubmission.rejection_reason || "Adjust the fields below and submit again."}
        </div>
      )}
      {pendingSubmission && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Pending admin review.</strong> Saving this form updates your
          pending submission for this offer.
        </div>
      )}
      {state.success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {state.message}
        </div>
      )}
      {state.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700"
        >
          {state.error}
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Promotional offer
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="admin-label" htmlFor="offer-title">
              Offer title *
            </label>
            <input
              id="offer-title"
              name="title"
              type="text"
              required
              defaultValue={pick<string>("title", offer?.title ?? "")}
              className="admin-input"
              placeholder="e.g. 15% off your next paddle"
            />
            <FieldError errors={state.fieldErrors} name="title" />
          </div>
          <div>
            <label className="admin-label" htmlFor="offer-code">
              Discount code *
            </label>
            <input
              id="offer-code"
              name="code"
              type="text"
              required
              defaultValue={pick<string>("code", offer?.code ?? "")}
              className="admin-input font-mono uppercase"
              placeholder="DEMOTOUR15"
            />
            <FieldError errors={state.fieldErrors} name="code" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="offer-description">
              Description
            </label>
            <textarea
              id="offer-description"
              name="description"
              rows={3}
              defaultValue={pick<string>(
                "description",
                offer?.description ?? "",
              )}
              className="admin-input"
              placeholder="Conditions, eligible products, redemption instructions…"
            />
            <FieldError errors={state.fieldErrors} name="description" />
          </div>
          <div>
            <label className="admin-label" htmlFor="offer-expires">
              Expiry date (optional)
            </label>
            <input
              id="offer-expires"
              name="expires_at"
              type="date"
              defaultValue={pick<string | null>(
                "expires_at",
                offer?.expires_at ?? null,
              ) ?? ""}
              className="admin-input"
            />
            <FieldError errors={state.fieldErrors} name="expires_at" />
          </div>
          <div className="flex items-end pb-2">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-500 text-navy">
              <input
                type="checkbox"
                name="active"
                defaultChecked={pick<boolean>("active", offer?.active ?? true)}
                className="h-4 w-4 accent-[#285fbf]"
              />
              Offer active on the public brand page
            </label>
          </div>
        </div>
        <p className="mt-4 rounded-xl bg-ice px-4 py-3 text-xs leading-relaxed text-muted">
          Players are directed to your own website to complete purchases. The
          tour platform never sells paddles or processes orders. You can have up
          to 3 offers, and only one offer can be active publicly at a time.
          Activating this offer will replace the current active one once
          approved.
        </p>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Send size={17} />
          )}
          {pending ? "Submitting…" : "Submit for approval"}
        </button>
        <Link href="/brand-portal/offers" className="btn btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
