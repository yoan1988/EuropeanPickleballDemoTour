import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Globe,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getAdminNetworkData, countryDisplayName, networkCountrySuggestions } from "@/lib/network";
import NetworkManagerForm from "@/components/admin/NetworkManagerForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { deleteNetworkCountry, deleteNetworkManager, saveNetworkCountry } from "@/actions/admin-network";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin - Network",
  robots: { index: false, follow: false },
};

const STATUS_STYLES: Record<string, string> = {
  published: "bg-emerald-100 text-emerald-700",
  draft: "bg-amber-100 text-amber-800",
  archived: "bg-ice text-muted",
};

export default async function AdminNetworkPage({
  searchParams,
}: {
  searchParams: Promise<{
    manager?: string;
    new?: string;
    deleted?: string;
    error?: string;
    country_saved?: string;
    country_deleted?: string;
    country_error?: string;
  }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const { managers, countries } = await getAdminNetworkData();
  const selectedManager = params.manager
    ? managers.find((manager) => manager.id === params.manager) ?? null
    : null;
  const showForm = Boolean(params.new) || Boolean(selectedManager);
  const activeCountryCodes = new Set(
    managers.filter((manager) => manager.status === "published").map((manager) => manager.country_code),
  );
  const publishedCount = managers.filter((manager) => manager.status === "published").length;
  const draftCount = managers.filter((manager) => manager.status === "draft").length;
  const visibleCountries = countries.filter((country) => !activeCountryCodes.has(country.country_code));

  const optionCodes = new Set([
    ...networkCountrySuggestions().map((item) => item.code),
    ...managers.map((manager) => manager.country_code),
    ...countries.map((country) => country.country_code),
  ]);
  const countryOptions = Array.from(optionCodes)
    .map((code) => ({ code, name: countryDisplayName(code, "en") }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">Public site</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">International network</h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
            Manage public country manager profiles and countries where we are coming soon or recruiting.
            The public section appears on the home page and brands page once at least 3 managers are published; below that it shows the recruitment state.
          </p>
        </div>
        {!showForm && (
          <Link href="/admin/network?new=1" className="btn btn-primary btn-sm">
            <Plus size={16} />
            Add country manager
          </Link>
        )}
      </div>

      {params.deleted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} /> Country manager deleted.
        </div>
      )}
      {params.country_saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} /> Country coverage saved.
        </div>
      )}
      {params.country_deleted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          <CheckCircle2 size={17} /> Country coverage removed.
        </div>
      )}
      {params.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {params.error === "delete" ? "Could not delete this country manager. Please try again." : "Something went wrong. Please try again."}
        </div>
      )}
      {params.country_error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {params.country_error === "code"
            ? "Enter a valid 2-letter ISO country code."
            : params.country_error === "active"
              ? "This country already has a published country manager. Edit or unpublish that manager first."
              : "Could not save the country coverage. Please try again."}
        </div>
      )}

      {showForm ? (
        <div className="space-y-5">
          <div>
            <Link href="/admin/network" className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand-ink">
              <ArrowLeft size={16} /> Back to network
            </Link>
            <h2 className="mt-3 font-display text-3xl font-800 uppercase text-navy">
              {selectedManager ? `Edit ${selectedManager.full_name}` : "Add country manager"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {selectedManager
                ? "Update the public profile, photo, status or consent."
                : "Create a draft first or publish immediately once the photo and consent are ready."}
            </p>
          </div>
          <NetworkManagerForm
            key={selectedManager?.id ?? "new"}
            manager={selectedManager}
            countryOptions={countryOptions}
          />
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
              <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Published managers</p>
              <p className="mt-1 font-display text-3xl font-800 text-navy">{publishedCount}</p>
              <p className="mt-1 text-xs text-muted">
                {publishedCount >= 3 ? "Map visible publicly" : `Map appears at ${3 - publishedCount} more`}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
              <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Drafts</p>
              <p className="mt-1 font-display text-3xl font-800 text-navy">{draftCount}</p>
              <p className="mt-1 text-xs text-muted">Profiles being prepared</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
              <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Coming soon / recruiting</p>
              <p className="mt-1 font-display text-3xl font-800 text-navy">{visibleCountries.length}</p>
              <p className="mt-1 text-xs text-muted">Countries without a published manager</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
              <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Public state</p>
              <p className="mt-1 font-display text-3xl font-800 text-navy">{publishedCount >= 3 ? "Map" : "Recruiting"}</p>
              <p className="mt-1 text-xs text-muted">Based on published managers</p>
            </div>
          </div>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-800 uppercase text-navy">Country managers</h2>
                <p className="mt-1 text-sm text-muted">Only published managers appear on the public site.</p>
              </div>
            </div>
            {managers.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-line px-6 py-10 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand-ink">
                  <Globe size={23} />
                </span>
                <h3 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No country managers yet</h3>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted">
                  Add the first confirmed country managers with photo, short bio and publishing consent.
                  Until 3 are published, visitors see the recruitment state on the public site.
                </p>
                <Link href="/admin/network?new=1" className="btn btn-primary btn-sm mt-5">
                  <Plus size={16} /> Add country manager
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {managers.map((manager) => (
                  <article key={manager.id} className="rounded-2xl border border-line p-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-ice">
                        {manager.photo_url ? (
                          <Image
                            src={manager.photo_url}
                            alt={`${manager.full_name} profile photo`}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center font-display text-2xl font-800 text-muted">
                            {manager.full_name.slice(0, 1)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-2xl font-800 uppercase leading-tight text-navy">{manager.full_name}</h3>
                          <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] ${STATUS_STYLES[manager.status] ?? "bg-ice text-muted"}`}>
                            {manager.status}
                          </span>
                          {manager.is_featured && (
                            <span className="rounded-full bg-brand/10 px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] text-brand-ink">Featured</span>
                          )}
                        </div>
                        <p className="mt-1 text-sm font-600 text-navy">
                          {countryDisplayName(manager.country_code, "en")} · {manager.country_code} · order {manager.display_order}
                        </p>
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{manager.bio}</p>
                        <p className="mt-1 text-xs text-muted">
                          {manager.consent_confirmed_at ? `Consent recorded ${new Date(manager.consent_confirmed_at).toLocaleDateString("en-GB")}` : "Consent not recorded yet"}
                          {manager.published_at ? ` · Published ${new Date(manager.published_at).toLocaleDateString("en-GB")}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/admin/network?manager=${manager.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-navy px-3.5 text-sm font-600 text-white transition-colors hover:bg-navy">
                          <Pencil size={15} /> Edit
                        </Link>
                        <form action={deleteNetworkManager}>
                          <input type="hidden" name="id" value={manager.id} />
                          <ConfirmSubmitButton
                            message={`Delete country manager ${manager.full_name}? This also removes their public profile.`}
                            ariaLabel={`Delete ${manager.full_name}`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 text-red-600 transition-colors hover:bg-red-50"
                          >
                            <Trash2 size={17} />
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <section id="countries" className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Coming soon / recruiting countries</h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">
          Countries without a published manager. When the public map is visible, these appear in grey/pattern and clicking them shows a recruitment card linking to the career page.
        </p>

        <form action={saveNetworkCountry} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
          <div className="lg:col-span-2">
            <label className="admin-label" htmlFor="country-code">Country code *</label>
            <input
              id="country-code"
              name="country_code"
              required
              maxLength={2}
              list="network-country-options"
              className="admin-input uppercase"
              placeholder="DE"
              autoComplete="off"
            />
            <datalist id="network-country-options">
              {countryOptions.map((country) => (
                <option key={country.code} value={country.code}>{country.name}</option>
              ))}
            </datalist>
          </div>
          <div>
            <label className="admin-label" htmlFor="country-status">Status</label>
            <select id="country-status" name="status" defaultValue="coming_soon" className="admin-input">
              <option value="coming_soon">Coming soon</option>
              <option value="recruiting">Recruiting</option>
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="country-order">Order</label>
            <input id="country-order" name="display_order" type="number" step={1} defaultValue={0} className="admin-input" />
          </div>
          <div className="lg:col-span-2">
            <label className="admin-label" htmlFor="country-note">Internal note</label>
            <input id="country-note" name="note" maxLength={500} className="admin-input" placeholder="Recruiting status, contact, expected launch…" />
          </div>
          <div>
            <button type="submit" className="btn btn-primary btn-sm w-full justify-center">
              <Plus size={15} /> Save country
            </button>
          </div>
        </form>

        {visibleCountries.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line bg-ice/40 px-4 py-4 text-sm text-muted">
            No coming-soon or recruiting countries added yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="py-2 pr-3">Country</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Order</th>
                  <th className="py-2 pr-3">Internal note</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visibleCountries.map((country) => (
                  <tr key={country.country_code}>
                    <td className="py-2.5 pr-3">
                      <p className="font-600 text-navy">{countryDisplayName(country.country_code, "en")}</p>
                      <p className="text-xs text-muted">{country.country_code}</p>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${country.status === "recruiting" ? "bg-amber-100 text-amber-800" : "bg-ice text-navy"}`}>
                        {country.status === "recruiting" ? "Recruiting" : "Coming soon"}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-navy">{country.display_order}</td>
                    <td className="py-2.5 pr-3 text-xs text-muted">{country.note || "—"}</td>
                    <td className="py-2.5">
                      <form action={deleteNetworkCountry}>
                        <input type="hidden" name="country_code" value={country.country_code} />
                        <ConfirmSubmitButton
                          message={`Remove ${countryDisplayName(country.country_code, "en")} from coming soon / recruiting countries?`}
                          ariaLabel={`Delete ${country.country_code}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 px-2.5 text-xs font-600 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={13} /> Delete
                        </ConfirmSubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
