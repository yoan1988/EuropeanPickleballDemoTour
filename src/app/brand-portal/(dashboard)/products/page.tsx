import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Pencil, Plus, Trash2 } from "lucide-react";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { deleteBrandProduct } from "@/actions/brand-portal";
import { requireBrand } from "@/lib/brand-auth";
import {
  getBrandProducts,
  getPendingSubmissions,
  payloadString,
} from "@/lib/brand-portal";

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
  const [products, pending] = await Promise.all([
    getBrandProducts(brand.id),
    getPendingSubmissions(brand.id),
  ]);
  const productSubmissions = pending.filter((item) =>
    item.type.startsWith("product_"),
  );
  const pendingCreates = productSubmissions.filter(
    (item) => item.type === "product_create",
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">
            Product management
          </p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
            Paddles
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            You can only list paddles you sent to the tour for demo. New paddles
            and edits stay pending until admin approval.
          </p>
        </div>
        <Link href="/brand-portal/products/new" className="btn btn-primary btn-sm">
          <Plus size={16} />
          Add paddle
        </Link>
      </div>

      {params.submitted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} />
          Request submitted for admin approval.
        </div>
      )}
      {params.pending && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This paddle already has a pending submission awaiting admin review.
        </div>
      )}

      {pendingCreates.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
          <h2 className="font-display text-lg font-800 uppercase text-navy">
            Pending new paddles
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-amber-950">
            {pendingCreates.map((submission) => (
              <li key={submission.id} className="flex flex-wrap gap-x-2">
                <span className="font-600">
                  {payloadString(submission.payload, "name")}
                </span>
                {payloadString(submission.payload, "demo_model") && (
                  <span className="text-amber-800">
                    (demo: {payloadString(submission.payload, "demo_model")})
                  </span>
                )}
                <span className="text-xs uppercase tracking-wide text-amber-700">
                  - Pending admin approval
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-800 uppercase text-navy">
            No paddles published yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Add a paddle you sent for the tour demo. It will appear on your
            public brand page once approved.
          </p>
          <Link href="/brand-portal/products/new" className="btn btn-primary btn-sm mt-5">
            <Plus size={16} />
            Add paddle
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((product) => {
            const pendingChange = productSubmissions.find(
              (item) =>
                item.target_id === product.id &&
                (item.type === "product_update" || item.type === "product_delete"),
            );
            return (
              <article
                key={product.id}
                className="rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-ice sm:h-24 sm:w-36">
                    <Image
                      src={product.image_url || "/images/event-placeholder.svg"}
                      alt={product.name}
                      fill
                      sizes="144px"
                      className="object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-2xl font-800 uppercase text-navy">
                        {product.name}
                      </h2>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] text-emerald-700">
                        Live
                      </span>
                      {pendingChange && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] text-amber-800">
                          {pendingChange.type === "product_delete"
                            ? "Deletion pending"
                            : "Changes pending"}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-muted">
                      {product.description || "No description provided."}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!pendingChange && (
                      <>
                        <Link
                          href={`/brand-portal/products/${product.id}`}
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-navy px-3.5 text-sm font-600 text-white transition-colors hover:bg-navy-700"
                        >
                          <Pencil size={15} />
                          Edit
                        </Link>
                        <form action={deleteBrandProduct}>
                          <input type="hidden" name="product_id" value={product.id} />
                          <ConfirmSubmitButton
                            message={`Request deletion of "${product.name}"? Admin approval is required.`}
                            ariaLabel={`Delete ${product.name}`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-red-200 text-red-600 transition-colors hover:bg-red-50"
                          >
                            <Trash2 size={17} />
                          </ConfirmSubmitButton>
                        </form>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
