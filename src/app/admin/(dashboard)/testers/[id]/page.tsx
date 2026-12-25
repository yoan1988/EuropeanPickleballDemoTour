import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import { getContactNotes, getKnownTags, getScopedTester } from "@/lib/admin-crm";
import { getAdminBrands } from "@/lib/data";
import { getEventOptions } from "@/lib/brand-portal";
import { addContactNote, updateContactTags } from "@/actions/admin-enquiries";
import { deleteTester } from "@/actions/testers";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import ContactEmails from "@/components/admin/ContactEmails";
import { getContactEmails } from "@/lib/email-log";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Tester", robots: { index: false, follow: false } };

export default async function AdminTesterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const context = await requireStaffContext();
  const { id } = await params;
  const tester = await getScopedTester(context, id);
  if (!tester) notFound();
  const [notes, knownTags, brands, events, emails] = await Promise.all([
    getContactNotes("tester", id),
    getKnownTags(),
    getAdminBrands(),
    getEventOptions(),
    getContactEmails("tester", id, 20, context),
  ]);
  const brandNames = new Map(brands.map((brand) => [brand.id, brand.name]));
  const eventTitle = events.find((event) => event.id === tester.event_id)?.title;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/testers" className="inline-flex items-center gap-1.5 text-sm font-600 text-muted hover:text-brand">
          <ArrowLeft size={16} /> Back to testers
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">Tester record</p>
            <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">{tester.full_name}</h1>
            <p className="mt-2 text-xs text-muted">Received {formatDateTime(tester.created_at)}{tester.locale ? ` · ${tester.locale}` : ""}</p>
          </div>
          {context.role === "admin" && (
            <form action={deleteTester}>
              <input type="hidden" name="id" value={tester.id} />
              <ConfirmSubmitButton message={`Delete tester ${tester.full_name}? This cannot be undone.`} ariaLabel="Delete tester" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-600 text-red-600 hover:bg-red-50">
                <Trash2 size={15} /> Delete
              </ConfirmSubmitButton>
            </form>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Tester information</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Full name</dt><dd className="mt-1 font-600 text-navy">{tester.full_name}</dd></div>
              <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Email</dt><dd className="mt-1 text-navy">{tester.email}</dd></div>
              <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Phone</dt><dd className="mt-1 text-navy">{tester.phone || "—"}</dd></div>
              <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Location</dt><dd className="mt-1 text-navy">{[tester.city, tester.country].filter(Boolean).join(", ") || "—"}</dd></div>
              <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Region</dt><dd className="mt-1 text-navy">{tester.region || "—"}</dd></div>
              <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Event</dt><dd className="mt-1 text-navy">{eventTitle || "Not specified"}</dd></div>
              <div className="sm:col-span-2"><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Brands tested</dt><dd className="mt-1 text-navy">{(tester.brand_ids ?? []).map((brandId) => brandNames.get(brandId) ?? brandId).join(", ") || "—"}</dd></div>
            </dl>
          </section>

          <ContactEmails messages={emails} composeHref={`/admin/emails/new?contact=tester:${tester.id}`} />

          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Internal notes</h2>
            <form action={addContactNote} className="mt-4">
              <input type="hidden" name="source" value="tester" />
              <input type="hidden" name="id" value={tester.id} />
              <textarea name="body" rows={3} required maxLength={2000} placeholder="Add a note about this tester..." className="admin-input" />
              <button type="submit" className="btn btn-primary btn-sm mt-3">Add note</button>
            </form>
            <div className="mt-5 space-y-3">
              {notes.length === 0 ? (
                <p className="text-sm text-muted">No notes yet.</p>
              ) : notes.map((note) => (
                <article key={note.id} className="rounded-xl bg-ice p-4 text-sm">
                  <p className="whitespace-pre-wrap leading-relaxed text-navy">{note.body}</p>
                  <p className="mt-2 text-xs text-muted">{note.author_email ?? "Staff"} · {formatDateTime(note.created_at)}</p>
                </article>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6 xl:col-span-4">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Tags</h2>
            <form action={updateContactTags} className="mt-4">
              <input type="hidden" name="source" value="tester" />
              <input type="hidden" name="id" value={tester.id} />
              <p className="text-xs text-muted">Base type tag: <strong className="text-navy">tester</strong> (kept automatically).</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {knownTags.map((tag) => (
                  <label key={tag} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-600 text-navy has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-white">
                    <input type="checkbox" name="tags" value={tag} defaultChecked={(tester.tags ?? []).includes(tag)} className="h-3.5 w-3.5 accent-[#285fbf]" />
                    {tag}
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">Predefined list only - no free-text tags.</p>
              <button type="submit" className="btn btn-secondary btn-sm mt-3">Save tags</button>
            </form>
          </section>
          <section className="rounded-2xl border border-line bg-white p-5 text-sm shadow-soft">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Record info</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div><dt className="font-700 text-muted">Tester ID</dt><dd className="break-all font-mono text-navy">{tester.id}</dd></div>
              <div><dt className="font-700 text-muted">Marketing consent</dt><dd className="text-navy">{tester.consent_marketing ? "Yes" : "No"}</dd></div>
              <div><dt className="font-700 text-muted">Created</dt><dd className="text-navy">{formatDateTime(tester.created_at)}</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
