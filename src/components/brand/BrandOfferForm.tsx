"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitBrandOffer } from "@/actions/brand-portal";
import type {
  BrandOffer,
  BrandPortalState,
  BrandSubmission,
} from "@/lib/types";

const initialState: BrandPortalState = {};

const OFFER_TEMPLATES = [
  {
    label: "10% off",
    title: "10% off your next paddle",
    code: "DEMOTOUR10",
    description: "Get 10% off eligible paddles on our website with this tour-exclusive code.",
  },
  {
    label: "15% off",
    title: "15% off your next paddle",
    code: "DEMOTOUR15",
    description: "Tour special: save 15% on eligible paddles when you order directly from our website.",
  },
  {
    label: "Free shipping",
    title: "Free shipping on your next order",
    code: "DEMOTOURSHIP",
    description: "Enjoy free shipping on eligible paddle orders placed on our website.",
  },
];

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
  const [title, setTitle] = useState(pick<string>("title", offer?.title ?? ""));
  const [code, setCode] = useState(pick<string>("code", offer?.code ?? ""));
  const [description, setDescription] = useState(
    pick<string>("description", offer?.description ?? ""),
  );
  const [codeType, setCodeType] = useState<"attribution" | "discount" | "perk">(
    pick<"attribution" | "discount" | "perk">("code_type", offer?.code_type ?? "discount"),
  );
  const [expiresAt, setExpiresAt] = useState(
    pick<string | null>("expires_at", offer?.expires_at ?? null) ?? "",
  );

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
        <div className="rounded-xl border border-[#EBED00]/60 bg-[#EBED00]/10 px-4 py-3 text-sm text-navy">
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

      {!offer && (
        <div className="rounded-xl border border-brand/20 bg-brand/5 px-4 py-3.5">
          <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-brand">
            Offer templates
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Start from a ready-made offer and edit the wording or code for your brand.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {OFFER_TEMPLATES.map((template) => (
              <button
                key={template.code}
                type="button"
                onClick={() => {
                  setCodeType("discount");
                  setTitle(template.title);
                  setCode(template.code);
                  setDescription(template.description);
                }}
                className="rounded-full border border-brand/25 bg-white px-3 py-1.5 text-xs font-700 text-navy transition-colors hover:border-brand hover:text-brand"
              >
                {template.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Offer / attribution code
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="offer-code-type">
              Code type *
            </label>
            <select
              id="offer-code-type"
              name="code_type"
              value={codeType}
              onChange={(event) => setCodeType(event.target.value as "attribution" | "discount" | "perk")}
              className="admin-input"
              required
            >
              <option value="attribution">Attribution code (tester email only, hidden from public page)</option>
              <option value="discount">Discount code (public page + tester email)</option>
              <option value="perk">Perk / bundle code (public page + tester email)</option>
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="offer-title">
              Offer title *
            </label>
            <input
              id="offer-title"
              name="title"
              type="text"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="admin-input"
              placeholder="e.g. 15% off your next paddle"
            />
            <FieldError errors={state.fieldErrors} name="title" />
          </div>
          <div>
            <label className="admin-label" htmlFor="offer-code">
              Code *
            </label>
            <input
              id="offer-code"
              name="code"
              type="text"
              required
              value={code}
              onChange={(event) => setCode(event.target.value)}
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
              value={description}
              onChange={(event) => setDescription(event.target.value)}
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
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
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
                className="h-4 w-4 accent-brand"
              />
              {codeType === "attribution"
                ? "Active for tester emails (never shown publicly)"
                : "Active public offer (also included in tester emails)"}
            </label>
          </div>
        </div>
        <p className="mt-4 rounded-xl bg-ice px-4 py-3 text-xs leading-relaxed text-muted">
          Players are directed to your own website to complete purchases. The
          tour never sells paddles or processes orders. You can have up to 3
          codes. Only one public discount or perk code can be active at a time;
          activating a public code replaces the current public one once
          approved. Attribution codes are used in tester emails, are hidden
          from the public brand page, and do not replace your public offer. If
          no attribution code is active, the Tour falls back to
          PDT-[BRAND]-TEST for tester emails. Discounts are never mandatory:
          your brand controls whether a code gives a discount, a perk, or only
          attribution.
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
