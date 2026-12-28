import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Paperclip, Save, Trash2 } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import { getContactNotes, getScopedTester } from "@/lib/admin-crm";
import { getAdminBrands } from "@/lib/data";
import { getEventOptions } from "@/lib/brand-portal";
import { getRegions } from "@/lib/regions";
import { addContactNote } from "@/actions/admin-enquiries";
import { deleteTester, updateTester } from "@/actions/testers";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import ContactEmails from "@/components/admin/ContactEmails";
import { getContactEmails } from "@/lib/email-log";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Tester", robots: { index: false, follow: false } };

const NOTE_ATTACHMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx,.zip";
const NOTE_ERRORS: Record<string, string> = {
  body: "Write a note before saving.",
  attachment: "Attachments must be up to 5 files and 10 MB total. Allowed: PDF, images, Word, Excel, CSV, TXT or ZIP.",
  save: "Could not save the note. Please try again.",
};

export default async function AdminTesterDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string; note_added?: string; note_error?: string }>;
}) {
  const context = await requireStaffContext();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const tester = await getScopedTester(context, id);
  if (!tester) notFound();
  const [notes, brands, events, emails, regions] = await Promise.all([
    getContactNotes("tester", id),
    getAdminBrands(),
    getEventOptions(),
    getContactEmails("tester", id, 20, context),
    getRegions(),
  ]);
  const eventTitle = events.find((event) => event.id === tester.event_id)?.title;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/contacts?tab=tester" className="inline-flex items-center gap-1.5 text-sm font-600 text-muted hover:text-brand-ink">
          <ArrowLeft size={16} /> Back to testers
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand-ink">Tester record</p>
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

      {query.saved && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Tester saved.
        </div>
      )}
      {query.note_added && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Note added.
        </div>
      )}
      {query.note_error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {NOTE_ERRORS[query.note_error] ?? NOTE_ERRORS.save}
        </div>
      )}
      {query.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {query.error === "email"
            ? "Enter a valid email address."
            : query.error === "brands"
              ? "Select at least one valid brand."
              : query.error === "event"
                ? "Select a valid event."
                : query.error === "phone"
                  ? "Phone number is too long (40 characters max)."
                  : "Check the tester fields and try again."}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <form action={updateTester} className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <input type="hidden" name="id" value={tester.id} />
            <h2 className="font-display text-xl font-800 uppercase text-navy">Tester information</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="admin-label" htmlFor="tester-full-name">Full name *</label>
                <input id="tester-full-name" name="full_name" required defaultValue={tester.full_name} className="admin-input" />
              </div>
              <div>
                <label className="admin-label" htmlFor="tester-email">Email *</label>
                <input id="tester-email" name="email" type="email" required defaultValue={tester.email} className="admin-input" />
              </div>
              <div>
                <label className="admin-label" htmlFor="tester-phone">Phone</label>
                <input id="tester-phone" name="phone" type="tel" maxLength={40} defaultValue={tester.phone ?? ""} className="admin-input" placeholder="+33 6 12 34 56 78" />
              </div>
              <div>
                <label className="admin-label" htmlFor="tester-region">Region</label>
                <select id="tester-region" name="region" defaultValue={tester.region ?? ""} className="admin-input">
                  <option value="">Not specified</option>
                  {regions.map((region) => (
                    <option key={region.code} value={region.code}>{region.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="admin-label" htmlFor="tester-country">Country *</label>
                <input id="tester-country" name="country" required defaultValue={tester.country} className="admin-input" />
              </div>
              <div>
                <label className="admin-label" htmlFor="tester-city">City *</label>
                <input id="tester-city" name="city" required defaultValue={tester.city} className="admin-input" />
              </div>
              <div className="sm:col-span-2">
                <label className="admin-label" htmlFor="tester-event">Event</label>
                <select id="tester-event" name="event_id" defaultValue={tester.event_id ?? ""} className="admin-input">
                  <option value="">Not specified</option>
                  {events.map((event) => (
                    <option key={event.id} value={event.id}>{event.title} - {event.city}, {event.country}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <span className="admin-label">Brands tested *</span>
                <div className="mt-1.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {brands.map((brand) => (
                    <label key={brand.id} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3 py-2.5 text-sm font-500 text-navy hover:bg-ice">
                      <input
                        type="checkbox"
                        name="brand_ids"
                        value={brand.id}
                        defaultChecked={(tester.brand_ids ?? []).includes(brand.id)}
                        className="h-4 w-4 accent-[#52b1e8]"
                      />
                      {brand.name}
                    </label>
                  ))}
                </div>
              </div>
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-muted sm:col-span-2">
                <input
                  type="checkbox"
                  name="consent_marketing"
                  value="yes"
                  defaultChecked={tester.consent_marketing}
                  className="mt-1 h-4 w-4 shrink-0 accent-[#52b1e8]"
                />
                <span>Marketing consent given</span>
              </label>
            </div>
            <button type="submit" className="btn btn-primary btn-sm mt-5">
              <Save size={15} /> Save tester
            </button>
          </form>

          <ContactEmails messages={emails} composeHref={`/admin/emails/new?contact=tester:${tester.id}`} />

          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Internal notes</h2>
            <form action={addContactNote} encType="multipart/form-data" className="mt-4">
              <input type="hidden" name="source" value="tester" />
              <input type="hidden" name="id" value={tester.id} />
              <textarea name="body" rows={3} required maxLength={2000} placeholder="Add a note about this tester..." className="admin-input" />
              <div className="mt-3">
                <label className="admin-label" htmlFor="tester-note-attachments">Attachments (optional)</label>
                <input
                  id="tester-note-attachments"
                  name="attachments"
                  type="file"
                  multiple
                  accept={NOTE_ATTACHMENT_ACCEPT}
                  className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy-700"
                />
                <p className="mt-1 text-xs text-muted">Up to 5 files per note, 10 MB total. PDF, images, Word, Excel, CSV, TXT or ZIP.</p>
              </div>
              <button type="submit" className="btn btn-primary btn-sm mt-3">Add note</button>
            </form>
            <div className="mt-5 space-y-3">
              {notes.length === 0 ? (
                <p className="text-sm text-muted">No notes yet.</p>
              ) : notes.map((note) => (
                <article key={note.id} className="rounded-xl bg-ice p-4 text-sm">
                  <p className="whitespace-pre-wrap leading-relaxed text-navy">{note.body}</p>
                  {note.attachments.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {note.attachments.map((attachment) => (
                        <a
                          key={attachment.id}
                          href={`/api/note-attachments/${attachment.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-600 text-navy hover:bg-mist"
                        >
                          <Paperclip size={12} /> {attachment.filename}
                        </a>
                      ))}
                    </div>
                  )}
                  <p className="mt-2 text-xs text-muted">{note.author_email ?? "Staff"} · {formatDateTime(note.created_at)}</p>
                </article>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6 xl:col-span-4">
          <section className="rounded-2xl border border-line bg-white p-5 text-sm shadow-soft">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Record info</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div><dt className="font-700 text-muted">Tester ID</dt><dd className="break-all font-mono text-navy">{tester.id}</dd></div>
              <div><dt className="font-700 text-muted">Current event</dt><dd className="text-navy">{eventTitle || "Not specified"}</dd></div>
              <div><dt className="font-700 text-muted">Marketing consent</dt><dd className="text-navy">{tester.consent_marketing ? "Yes" : "No"}</dd></div>
              {tester.consent_at && <div><dt className="font-700 text-muted">Consent at</dt><dd className="text-navy">{formatDateTime(tester.consent_at)}</dd></div>}
              <div><dt className="font-700 text-muted">Language</dt><dd className="text-navy">{tester.locale ?? "en"}</dd></div>
              <div><dt className="font-700 text-muted">Created</dt><dd className="text-navy">{formatDateTime(tester.created_at)}</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
