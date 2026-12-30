"use client";

import { useActionState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import RichTextEditor from "@/components/RichTextEditor";
import { submitBrandProduct } from "@/actions/brand-portal";
import { SPEC_FIELDS } from "@/lib/specs";
import { PLAY_STYLES, normalizePlayStyle } from "@/lib/paddles";
import type {
  BrandPortalState,
  BrandProduct,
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

export default function BrandProductForm({
  product,
  demoPaddleId,
  demoModel,
  pendingSubmission,
  rejectedSubmission,
  onCancel,
}: {
  product?: BrandProduct | null;
  demoPaddleId?: string;
  demoModel?: string;
  pendingSubmission?: BrandSubmission | null;
  rejectedSubmission?: BrandSubmission | null;
  onCancel?: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    submitBrandProduct,
    initialState,
  );
  const payload = pendingSubmission?.payload ?? rejectedSubmission?.payload ?? {};

  const textValue = (key: string, fallback: string): string => {
    if (key in payload) {
      const value = payload[key];
      return typeof value === "string" ? value : "";
    }
    return fallback;
  };

  const name = textValue("name", product?.name ?? "");
  const description = textValue("description", product?.description ?? "");
  const productUrl = textValue("product_url", product?.product_url ?? "");
  const rawPlayStyle =
    "play_style" in payload
      ? payload.play_style
      : product?.play_style ?? null;
  const playStyle = normalizePlayStyle(rawPlayStyle);
  const features = textValue(
    "features",
    product?.features || product?.technologies || "",
  );

  const productImages =
    product?.image_urls && product.image_urls.length > 0
      ? product.image_urls
      : product?.image_url
        ? [product.image_url]
        : [];
  const existingImages = Array.isArray(payload.image_urls)
    ? (payload.image_urls as unknown[]).filter(
        (item): item is string => typeof item === "string",
      )
    : "image_url" in payload && typeof payload.image_url === "string"
      ? [payload.image_url]
      : productImages;

  const liveSpecs = product?.specifications ?? {};
  const payloadSpecs =
    payload.specifications &&
    typeof payload.specifications === "object" &&
    !Array.isArray(payload.specifications)
      ? (payload.specifications as Record<string, unknown>)
      : null;
  const specValue = (key: string): string => {
    if (payloadSpecs && typeof payloadSpecs[key] === "string") {
      return payloadSpecs[key] as string;
    }
    return liveSpecs[key] ?? "";
  };

  return (
    <form action={formAction} className="space-y-6">
      {product?.id && <input type="hidden" name="product_id" value={product.id} />}
      <input
        type="hidden"
        name="demo_paddle_id"
        value={product?.demo_paddle_id ?? demoPaddleId ?? ""}
      />

      {!pendingSubmission && rejectedSubmission && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <strong>Rejected changes loaded.</strong>{" "}
          {rejectedSubmission.rejection_reason || "Adjust the fields below and submit again."}
        </div>
      )}
      {pendingSubmission && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Pending admin review.</strong> Saving this form updates your
          pending submission for this paddle.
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
          Paddle model
        </h2>
        <p className="mt-3 rounded-xl bg-ice px-4 py-3 text-sm text-navy">
          Demo paddle sent for the tour:{" "}
          <span className="font-600">
            {demoModel || textValue("demo_model", "Demo model")}
          </span>
        </p>

        <div className="mt-5 grid gap-5">
          <div>
            <label className="admin-label" htmlFor="product-name">
              Paddle name *
            </label>
            <input
              id="product-name"
              name="name"
              type="text"
              required
              defaultValue={name}
              className="admin-input"
              placeholder="Model name shown to players"
            />
            <FieldError errors={state.fieldErrors} name="name" />
          </div>
          <fieldset>
            <legend className="admin-label">Primary playing style *</legend>
            <div className="mt-1 grid gap-2 sm:grid-cols-3">
              {PLAY_STYLES.map((style) => (
                <label
                  key={style}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-600 text-navy transition-colors hover:border-brand/40 has-[:checked]:border-brand has-[:checked]:bg-brand/5"
                >
                  <input
                    type="radio"
                    name="play_style"
                    value={style}
                    required
                    defaultChecked={playStyle === style}
                    className="h-4 w-4 accent-[#52b1e8]"
                  />
                  {style === "all_court" ? "All-Court" : style === "power" ? "Power" : "Control"}
                </label>
              ))}
            </div>
            <FieldError errors={state.fieldErrors} name="play_style" />
          </fieldset>
          <div>
            <span className="admin-label">Description * (max 400 characters)</span>
            <RichTextEditor
              id="product-description"
              name="description"
              initialHtml={description}
              maxLength={400}
              placeholder="Present the paddle, its playing style and key benefits."
            />
            <FieldError errors={state.fieldErrors} name="description" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Technical specifications
        </h2>
        <p className="mt-1 text-sm text-muted">
          Paddle specifications as a table. Examples are illustrative, not
          verified specifications of this model.
        </p>
        <div className="mt-4 overflow-hidden rounded-xl border border-line">
          <div className="grid grid-cols-2 bg-ice px-4 py-2 font-display text-xs font-700 uppercase tracking-[0.1em] text-navy">
            <span>Specification</span>
            <span>Value</span>
          </div>
          <div className="divide-y divide-line">
            {SPEC_FIELDS.map((field) => (
              <div
                key={field.key}
                className="grid grid-cols-2 items-center gap-3 px-4 py-2.5"
              >
                <label
                  htmlFor={`spec-${field.key}`}
                  className="text-sm font-600 text-navy"
                >
                  {field.label}
                </label>
                <div>
                  <input
                    id={`spec-${field.key}`}
                    name={`spec_${field.key}`}
                    type="text"
                    defaultValue={specValue(field.key)}
                    className="admin-input"
                    placeholder={field.placeholder}
                  />
                  <FieldError
                    errors={state.fieldErrors}
                    name={`spec_${field.key}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Technologies &amp; features
        </h2>
        <p className="mt-1 text-sm text-muted">
          Bullet-point list. Select text and use Bold or Bullets to format your
          content.
        </p>
        <div className="mt-4">
          <RichTextEditor
            id="product-features"
            name="features"
            initialHtml={features}
            maxLength={1500}
            defaultList
            placeholder="Add a technology or feature and press Enter for a new bullet."
          />
          <FieldError errors={state.fieldErrors} name="features" />
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Paddle images
        </h2>
        <p className="mt-1 text-sm text-muted">
          Upload up to 8 images. You can keep or remove current images below.
        </p>

        {existingImages.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {existingImages.map((url, index) => (
              <label
                key={`${url}-${index}`}
                className="group block overflow-hidden rounded-xl border border-line bg-ice"
              >
                <span className="relative block aspect-[4/3]">
                  <Image
                    src={url}
                    alt={name || `Paddle image ${index + 1}`}
                    fill
                    sizes="200px"
                    className="object-contain p-2"
                  />
                </span>
                <span className="flex items-center gap-2 p-2 text-xs font-600 text-navy">
                  <input
                    type="checkbox"
                    name="keep_image"
                    value={url}
                    defaultChecked
                    className="h-3.5 w-3.5 accent-[#52b1e8]"
                  />
                  Keep image
                </span>
              </label>
            ))}
          </div>
        )}

        <div className="mt-4">
          <label className="admin-label" htmlFor="product-images">
            Add images (max 8 total)
          </label>
          <input
            id="product-images"
            name="images"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="block w-full text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-navy file:px-4 file:py-2 file:font-display file:text-sm file:font-700 file:uppercase file:tracking-[0.08em] file:text-white hover:file:bg-navy"
          />
          <FieldError errors={state.fieldErrors} name="images" />
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Product link
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          If applicable, enter the product link to your regional partner website, exclusive retailer or local brand website for the relevant country. If you don&apos;t have a specific partnership or retailer to promote, use your main website (e.g. yourbrand.com/productX). This link will be shared with players during the event so they can purchase the paddle directly from your selected website.
        </p>
        <div className="mt-4">
          <label className="admin-label" htmlFor="product-url">
            Product page URL (optional)
          </label>
          <input
            id="product-url"
            name="product_url"
            type="url"
            defaultValue={productUrl}
            className="admin-input"
            placeholder="https://brand.com/products/model"
          />
          <FieldError errors={state.fieldErrors} name="product_url" />
        </div>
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
        {onCancel ? (
          <button type="button" onClick={onCancel} className="btn btn-secondary">
            Cancel
          </button>
        ) : (
          <Link href="/brand-portal/products" className="btn btn-secondary">
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}
