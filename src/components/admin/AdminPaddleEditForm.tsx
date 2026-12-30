"use client";

import { useActionState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader2, Save } from "lucide-react";
import RichTextEditor from "@/components/RichTextEditor";
import { updateAdminPaddle } from "@/actions/admin-paddles";
import { PLAY_STYLES, normalizePlayStyle, type AdminPaddleFormState } from "@/lib/paddles";
import { SPEC_FIELDS } from "@/lib/specs";
import type { AdminPaddleRecord } from "@/lib/types";

const initialState: AdminPaddleFormState = {};

function FieldError({ errors, name }: { errors?: Record<string, string>; name: string }) {
  if (!errors?.[name]) return null;
  return <p className="field-error">{errors[name]}</p>;
}

export default function AdminPaddleEditForm({
  product,
  returnTo,
  cancelHref,
}: {
  product: AdminPaddleRecord;
  returnTo: string;
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState(updateAdminPaddle, initialState);
  const playStyle = normalizePlayStyle(product.play_style);
  const images =
    product.image_urls && product.image_urls.length > 0
      ? product.image_urls
      : product.image_url
        ? [product.image_url]
        : [];

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="product_id" value={product.id} />
      <input type="hidden" name="return_to" value={returnTo} />

      {state.error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700">
          {state.error}
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Paddle card</h2>
        <div className="mt-5 grid gap-5">
          <div>
            <label className="admin-label" htmlFor="admin-product-name">Paddle name *</label>
            <input
              id="admin-product-name"
              name="name"
              type="text"
              required
              defaultValue={product.name}
              className="admin-input"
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
              id="admin-product-description"
              name="description"
              initialHtml={product.description ?? ""}
              maxLength={400}
              placeholder="Present the paddle, its playing style and key benefits."
            />
            <FieldError errors={state.fieldErrors} name="description" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Technical specifications</h2>
        <div className="mt-4 overflow-hidden rounded-xl border border-line">
          <div className="grid grid-cols-2 bg-ice px-4 py-2 font-display text-xs font-700 uppercase tracking-[0.1em] text-navy">
            <span>Specification</span>
            <span>Value</span>
          </div>
          <div className="divide-y divide-line">
            {SPEC_FIELDS.map((field) => (
              <div key={field.key} className="grid grid-cols-2 items-center gap-3 px-4 py-2.5">
                <label htmlFor={`admin-spec-${field.key}`} className="text-sm font-600 text-navy">
                  {field.label}
                </label>
                <div>
                  <input
                    id={`admin-spec-${field.key}`}
                    name={`spec_${field.key}`}
                    type="text"
                    defaultValue={product.specifications?.[field.key] ?? ""}
                    className="admin-input"
                    placeholder={field.placeholder}
                  />
                  <FieldError errors={state.fieldErrors} name={`spec_${field.key}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Technologies &amp; features</h2>
        <div className="mt-4">
          <RichTextEditor
            id="admin-product-features"
            name="features"
            initialHtml={product.features || product.technologies || ""}
            maxLength={1500}
            defaultList
            placeholder="Add a technology or feature and press Enter for a new bullet."
          />
          <FieldError errors={state.fieldErrors} name="features" />
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Paddle images</h2>
        <p className="mt-1 text-sm text-muted">Upload up to 8 images. Keep or remove current images below.</p>
        {images.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((url, index) => (
              <label key={`${url}-${index}`} className="group block overflow-hidden rounded-xl border border-line bg-ice">
                <span className="relative block aspect-[4/3]">
                  <Image src={url} alt={`${product.name} image ${index + 1}`} fill sizes="200px" className="object-contain p-2" />
                </span>
                <span className="flex items-center gap-2 p-2 text-xs font-600 text-navy">
                  <input type="checkbox" name="keep_image" value={url} defaultChecked className="h-3.5 w-3.5 accent-[#52b1e8]" />
                  Keep image
                </span>
              </label>
            ))}
          </div>
        )}
        <div className="mt-4">
          <label className="admin-label" htmlFor="admin-product-images">Add images (max 8 total)</label>
          <input
            id="admin-product-images"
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
        <h2 className="font-display text-xl font-800 uppercase text-navy">Product link</h2>
        <div className="mt-4">
          <label className="admin-label" htmlFor="admin-product-url">Product page URL (optional)</label>
          <input
            id="admin-product-url"
            name="product_url"
            type="url"
            defaultValue={product.product_url ?? ""}
            className="admin-input"
            placeholder="https://brand.com/products/model"
          />
          <FieldError errors={state.fieldErrors} name="product_url" />
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? <Loader2 size={18} className="animate-spin" /> : <Save size={17} />}
          {pending ? "Saving…" : "Save paddle"}
        </button>
        <Link href={cancelHref} className="btn btn-secondary">Back to paddles</Link>
      </div>
    </form>
  );
}
