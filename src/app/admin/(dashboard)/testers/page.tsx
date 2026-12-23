import type { Metadata } from "next";
import { Users, Trash2, CheckCircle2 } from "lucide-react";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { deleteTester } from "@/actions/testers";
import { getAdminBrands } from "@/lib/data";
import { getAdminTesters } from "@/lib/brand-portal";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Testers",
  robots: { index: false, follow: false },
};

export default async function AdminTestersPage() {
  const [testers, brands] = await Promise.all([
    getAdminTesters(),
    getAdminBrands(),
  ]);
  const brandNames = new Map(brands.map((brand) => [brand.id, brand.name]));

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand">
          Player feedback
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          Testers
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          People who tested demo gear and agreed to be contacted by brand
          partners with marketing information.
        </p>
      </div>

      {testers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
            <Users size={24} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
            No testers yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Submissions from the brands page will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {testers.map((tester) => (
            <article
              key={tester.id}
              className="rounded-2xl border border-line bg-white p-5 shadow-soft"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl font-800 uppercase text-navy">
                      {tester.full_name}
                    </h2>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] text-emerald-700">
                      Marketing consent
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Submitted {formatDateTime(tester.created_at)}
                  </p>
                </div>
                <form action={deleteTester}>
                  <input type="hidden" name="id" value={tester.id} />
                  <ConfirmSubmitButton
                    message={`Delete tester ${tester.full_name}? This cannot be undone.`}
                    ariaLabel={`Delete tester ${tester.full_name}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 transition-colors hover:bg-red-50"
                  >
                    <Trash2 size={16} />
                  </ConfirmSubmitButton>
                </form>
              </div>
              <div className="mt-4 grid gap-2 rounded-xl bg-ice p-4 text-sm text-navy sm:grid-cols-2">
                <p>
                  <span className="font-700 text-muted">Email:</span>{" "}
                  <a href={`mailto:${tester.email}`} className="font-600 underline">
                    {tester.email}
                  </a>
                </p>
                <p>
                  <span className="font-700 text-muted">Phone:</span>{" "}
                  {tester.phone || "-"}
                </p>
                <p>
                  <span className="font-700 text-muted">Location:</span>{" "}
                  {tester.city}, {tester.country}
                </p>
                <p className="flex flex-wrap items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  <span className="font-700 text-muted">Brands:</span>{" "}
                  {tester.brand_ids
                    .map((id) => brandNames.get(id) ?? "Brand")
                    .join(", ")}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
