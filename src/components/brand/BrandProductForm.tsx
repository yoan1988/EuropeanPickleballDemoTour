"use client";

import { useActionState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitBrandProduct } from "@/actions/brand-portal";
import type {
  BrandPortalState,
  BrandProduct,
  BrandSubmission,
  DemoPaddle,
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
  demoPaddles = [],
  demoModel,
  pendingSubmission,
}: {
  product?: BrandProduct | null;
  demoPaddles?: DemoPaddle[];
  demoModel?: string;
  pendingSubmission?: BrandSubmission | null;
}) {
  const [state, formAction, pending] = useActionState(
    submitBrandProduct,
    initialState,
  );
  const payload = pendingSubmission?.payload ?? {};
  const pick = <T,>(key: string, fallback: T): T =>
    key in payload ? ((payload[key] as T) ?? fallback) : fallback;
  const imageUrl = pick<string | null>("image_url", product?.image_url ?? null);
  const name = pick<string>("name", product?.name ?? "");

  return (
    <form action={formAction} className="space-y-6">
      {product?.id && <input type="hidden" name="product_id" value={product.id} />}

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
        {product ? (
          <p className="mt-3 rounded-xl bg-ice px-4 py-3 text-sm text-navy">
            Demo paddle sent for the tour:{" "}
            <span className="font-600">{demoModel || "Demo model"}</span>
          </p>
        ) : (
          <div className="mt-5">
            <label className="admin-label" htmlFor="product-demo-paddle">
              Demo paddle sent for the tour *
            </label>
            <select
              id="product-demo-paddle"
              name="demo_paddle_id"
              required
              defaultValue={pick<string>("demo_paddle_id", "")}
              className="admin-input"
            >
              <option value="">Select a demo paddle</option>
              {demoPaddles.map((paddle) => (
                <option key={paddle.id} value={paddle.id}>
                  {paddle.model_name}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-muted">
              You can only add paddles that you sent to the tour for demo and
              that were registered by the tour team.
            </p>
            <FieldError errors={state.fieldErrors} name="demo_paddle_id" />
          </div>
        )}

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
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
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="product-description">
              Description
            </label>
            <textarea
              id="product-description"
              name="description"
              rows={3}
              defaultValue={pick<string>("description", product?.description ?? "")}
              className="admin-input"
              placeholder="Present the paddle, its playing style and key benefits."
            />
            <FieldError errors={state.fieldErrors} name="description" />
          </div>
          <div>
            <label className="admin-label" htmlFor="product-specs">
              Specifications
            </label>
            <textarea
              id="product-specs"
              name="specs"
              rows={4}
              defaultValue={pick<string>("specs", product?.specs ?? "")}
              className="admin-input"
              placeholder="Weight, core, face material, grip, length…"
            />
            <FieldError errors={state.fieldErrors} name="specs" />
          </div>
          <div>
            <label className="admin-label" htmlFor="product-technologies">
              Technologies
            </label>
            <textarea
              id="product-technologies"
              name="technologies"
              rows={4}
              defaultValue={pick<string>(
                "technologies",
                product?.technologies ?? "",
              )}
              className="admin-input"
              placeholder="Technology names and construction details."
            />
            <FieldError errors={state.fieldErrors} name="technologies" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="product-features">
              Features
            </label>
            <textarea
              id="product-features"
              name="features"
              rows={3}
              defaultValue={pick<string>("features", product?.features ?? "")}
              className="admin-input"
              placeholder="Power, control, spin, feel, best for…"
            />
            <FieldError errors={state.fieldErrors} name="features" />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor="product-url">
              Product page URL (optional)
            </label>
            <input
              id="product-url"
              name="product_url"
              type="url"
              defaultValue={pick<string>("product_url", product?.product_url ?? "")}
              className="admin-input"
              placeholder="https://brand.com/products/model"
            />
            <FieldError errors={state.fieldErrors} name="product_url" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Paddle image
        </h2>
        {imageUrl && (
          <div className="mt-4">
            <div className="relative h-40 w-full max-w-sm overflow-hidden rounded-xl border border-line bg-ice">
              <Image
                src={imageUrl}
                alt={name || "Paddle image"}
                fill
                sizes="384px"
                className="object-contain"
              />
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-navy">
              <input
                type="checkbox"
                name="remove_image"
                value="yes"
                className="h-4 w-4 accent-[#2353a2]"
              />
              Remove current image
            </label>
          </div>
        )}
        <div className="mt-4">
          <label className="admin-label" htmlFor="product-image">
            {imageUrl ? "Replace image" : "Upload image"}
          </label>
          <input
            id="product-image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
            className="block w-full text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-navy file:px-4 file:py-2 file:font-display file:text-sm file:font-700 file:uppercase file:tracking-[0.08em] file:text-white hover:file:bg-navy-700"
          />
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
        <Link href="/brand-portal/products" className="btn btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
