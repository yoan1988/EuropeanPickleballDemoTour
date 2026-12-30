import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Paperclip, Trash2 } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  getScopedEnquiry,
  getContactNotes,
  getStaffList,
  getStaffCountryOptions,
} from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import {
  addContactNote,
  archiveEnquiry,
  restoreEnquiry,
  updateEnquiry,
} from "@/actions/admin-enquiries";
import { deleteEnquiry } from "@/actions/admin-enquiries";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import ContactEmails from "@/components/admin/ContactEmails";
import EnquiryAssignForm from "@/components/admin/EnquiryAssignForm";
import ContactFields from "@/components/admin/ContactFields";
import { getContactEmails } from "@/lib/email-log";
import { formatDateTime } from "@/lib/format";
import { NEXT_ACTION_TIME_OPTIONS } from "@/lib/next-action";
import { isEnquiryActionNeeded } from "@/lib/action-highlight";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Enquiry", robots: { index: false, follow: false } };

const STATUS_OPTIONS = [
  ["new", "Not done"],
  ["in_progress", "In progress"],
  ["done", "Done"],
  ["archived", "Archived"],
] as const;

const TYPE_LABELS: Record<string, string> = {
  brand: "Brand",
  club: "Club & organizer",
  player: "Player",
  other: "Other",
};

const SOURCE_LABELS: Record<string, string> = {
  website: "Website form (submitted by contact)",
  admin: "Added manually by admin",
  staff: "Added manually by staff",
};

const NOTE_ATTACHMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx,.zip";
const NOTE_ERRORS: Record<string, string> = {
  body: "Write a note before saving.",
  attachment: "Attachments must be up to 5 files and 10 MB total. Allowed: PDF, images, Word, Excel, CSV, TXT or ZIP.",
  save: "Could not save the note. Please try again.",
};

export default async function AdminEnquiryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; assigned?: string; archived?: string; restored?: string; error?: string; note_added?: string; note_error?: string }>;
}) {
  const context = await requireStaffContext();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const enquiry = await getScopedEnquiry(context, id);
  if (!enquiry) notFound();
  const [notes, regions, countryOptions, emails, staffList] = await Promise.all([
    getContactNotes("enquiry", id),
    getRegions(),
    getStaffCountryOptions(),
    getContactEmails("enquiry", id, 20, context),
    context.role === "admin" ? getStaffList() : Promise.resolve([]),
  ]);
  const assignedStaffEmail = enquiry.assigned_staff_id
    ? staffList.find((member) => member.id === enquiry.assigned_staff_id)?.email ?? "Staff"
    : null;
  const isWebsiteSubmission = (enquiry.entry_source ?? "website") === "website";
  const location = [enquiry.city, enquiry.country].filter(Boolean).join(", ") || "—";
  const needsAction = isEnquiryActionNeeded(enquiry);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/enquiries" className="inline-flex items-center gap-1.5 text-sm font-600 text-muted hover:text-brand-ink">
          <ArrowLeft size={16} /> Back to enquiries
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand-ink">Enquiry record</p>
            <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">{enquiry.contact_name}</h1>
            <p className="mt-2 text-xs text-muted">
              {enquiry.type} · received {formatDateTime(enquiry.created_at)}
              {enquiry.locale ? ` · ${enquiry.locale}` : ""}
            </p>
          </div>
          {enquiry.status === "done" && (
            <form action={archiveEnquiry}>
              <input type="hidden" name="id" value={enquiry.id} />
              <input type="hidden" name="return" value="detail" />
              <button type="submit" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-600 text-navy hover:bg-ice">Archive</button>
            </form>
          )}
          {enquiry.status === "archived" && (
            <form action={restoreEnquiry}>
              <input type="hidden" name="id" value={enquiry.id} />
              <input type="hidden" name="return" value="detail" />
              <button type="submit" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-600 text-navy hover:bg-ice">Restore to Done</button>
            </form>
          )}
          {context.role === "admin" && enquiry.type === "brand" && (
            <Link
              href={`/admin/brands/new?enquiry=${enquiry.id}`}
              className="btn btn-primary btn-sm"
            >
              Create brand page
            </Link>
          )}
          {context.role === "admin" && (
            <form action={deleteEnquiry}>
              <input type="hidden" name="id" value={enquiry.id} />
              <ConfirmSubmitButton message={`Delete enquiry from ${enquiry.contact_name}? This cannot be undone.`} ariaLabel="Delete enquiry" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-600 text-red-600 hover:bg-red-50">
                <Trash2 size={15} /> Delete
              </ConfirmSubmitButton>
            </form>
          )}
        </div>
      </div>

      {query.saved && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Enquiry saved.</p>}
      {query.assigned && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Assignment saved.</p>}
      {query.archived && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Enquiry archived.</p>}
      {query.restored && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Enquiry restored to Done.</p>}
      {query.note_added && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Note added.</p>}
      {query.note_error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{NOTE_ERRORS[query.note_error] ?? NOTE_ERRORS.save}</p>}
      {query.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {query.error === "participants" ? "Participant estimate must be between 10 and 100 (100 displays as 100+)." : "Could not save. Please check the fields and try again."}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          {isWebsiteSubmission && (
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-800 uppercase text-navy">Submitted by contact</h2>
                  <p className="mt-1 text-xs text-muted">Original form data is locked and stays exactly as the contact sent it. Only internal CRM fields below can be edited.</p>
                </div>
                <span className="rounded-full bg-ice px-2.5 py-1 text-[0.65rem] font-700 uppercase tracking-[0.08em] text-brand-ink">Read-only</span>
              </div>
              <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Type</dt><dd className="mt-1 font-600 text-navy">{TYPE_LABELS[enquiry.type] ?? enquiry.type}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Contact name</dt><dd className="mt-1 text-navy">{enquiry.contact_name}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Email</dt><dd className="mt-1 break-all text-navy">{enquiry.email}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Phone</dt><dd className="mt-1 break-all text-navy">{enquiry.phone || "—"}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">WhatsApp</dt><dd className="mt-1 break-all text-navy">{enquiry.whatsapp || "—"}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">WeChat</dt><dd className="mt-1 break-all text-navy">{enquiry.wechat || "—"}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Zalo</dt><dd className="mt-1 break-all text-navy">{enquiry.zalo || "—"}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Organization</dt><dd className="mt-1 text-navy">{enquiry.organization || "—"}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Location</dt><dd className="mt-1 text-navy">{location}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Region</dt><dd className="mt-1 text-navy">{enquiry.region || "—"}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Website</dt><dd className="mt-1 break-all text-navy">{enquiry.website || "—"}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Instagram</dt><dd className="mt-1 break-all text-navy">{enquiry.instagram || "—"}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">TikTok</dt><dd className="mt-1 break-all text-navy">{enquiry.tiktok || "—"}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Preferred dates</dt><dd className="mt-1 text-navy">{enquiry.preferred_dates || "—"}</dd></div>
                <div><dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Estimated participants</dt><dd className="mt-1 text-navy">{enquiry.estimated_participants ? (enquiry.estimated_participants >= 100 ? "100+" : enquiry.estimated_participants) : "—"}</dd></div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Message from contact</dt>
                  <dd className="mt-1 whitespace-pre-wrap rounded-xl bg-ice p-4 leading-relaxed text-navy">{enquiry.message}</dd>
                </div>
              </dl>
            </section>
          )}

          <form action={updateEnquiry} className={`rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6 ${needsAction ? "needs-action" : ""}`}>
            <input type="hidden" name="id" value={enquiry.id} />
            <h2 className="font-display text-xl font-800 uppercase text-navy">
              {isWebsiteSubmission ? "Internal CRM fields" : "Edit contact"}
            </h2>
            {isWebsiteSubmission && (
              <p className="mt-1 text-xs text-muted">These fields are managed by the tour team. Submitted contact details and the message remain unchanged.</p>
            )}
            {isWebsiteSubmission ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="admin-label" htmlFor="e-status">Pipeline status *</label>
                  <select id="e-status" name="status" defaultValue={enquiry.status} className="admin-input">
                    {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="admin-label" htmlFor="e-role">Role / position</label>
                  <input id="e-role" name="role_title" maxLength={160} defaultValue={enquiry.role_title ?? ""} className="admin-input" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="e-phone">Phone {enquiry.phone ? "(submitted — locked)" : "(add manually)"}</label>
                  <input id="e-phone" name="phone" type="tel" maxLength={50} defaultValue={enquiry.phone ?? ""} readOnly={Boolean(enquiry.phone)} className="admin-input read-only:bg-ice" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="e-whatsapp">WhatsApp {enquiry.whatsapp ? "(submitted — locked)" : "(add manually)"}</label>
                  <input id="e-whatsapp" name="whatsapp" type="tel" maxLength={50} defaultValue={enquiry.whatsapp ?? ""} readOnly={Boolean(enquiry.whatsapp)} className="admin-input read-only:bg-ice" placeholder="+33 6 12 34 56 78" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="e-wechat">WeChat {enquiry.wechat ? "(submitted — locked)" : "(add manually)"}</label>
                  <input id="e-wechat" name="wechat" maxLength={100} defaultValue={enquiry.wechat ?? ""} readOnly={Boolean(enquiry.wechat)} className="admin-input read-only:bg-ice" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="e-zalo">Zalo {enquiry.zalo ? "(submitted — locked)" : "(add manually)"}</label>
                  <input id="e-zalo" name="zalo" maxLength={100} defaultValue={enquiry.zalo ?? ""} readOnly={Boolean(enquiry.zalo)} className="admin-input read-only:bg-ice" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="e-website">Website {enquiry.website ? "(submitted — locked)" : "(add manually)"}</label>
                  <input id="e-website" name="website" maxLength={300} defaultValue={enquiry.website ?? ""} readOnly={Boolean(enquiry.website)} className="admin-input read-only:bg-ice" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="e-instagram">Instagram {enquiry.instagram ? "(submitted — locked)" : "(add manually)"}</label>
                  <input id="e-instagram" name="instagram" maxLength={200} defaultValue={enquiry.instagram ?? ""} readOnly={Boolean(enquiry.instagram)} className="admin-input read-only:bg-ice" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="e-tiktok">TikTok {enquiry.tiktok ? "(submitted — locked)" : "(add manually)"}</label>
                  <input id="e-tiktok" name="tiktok" maxLength={200} defaultValue={enquiry.tiktok ?? ""} readOnly={Boolean(enquiry.tiktok)} className="admin-input read-only:bg-ice" />
                </div>
                <div className="sm:col-span-2">
                  <label className="admin-label" htmlFor="e-next-action">Next action due (date &amp; time)</label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input id="e-next-action" name="next_action_date" type="date" aria-label="Next action date" defaultValue={enquiry.next_action_date ?? ""} className="admin-input" />
                    <select id="e-next-action-time" name="next_action_time" aria-label="Next action time" defaultValue={enquiry.next_action_time ?? ""} className="admin-input">
                      <option value="">No time</option>
                      {NEXT_ACTION_TIME_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <ContactFields
                  variant="edit"
                  idPrefix="e"
                  regions={regions}
                  countryOptions={countryOptions}
                  values={{
                    type: enquiry.type,
                    contact_name: enquiry.contact_name,
                    email: enquiry.email,
                    phone: enquiry.phone,
                    whatsapp: enquiry.whatsapp,
                    wechat: enquiry.wechat,
                    zalo: enquiry.zalo,
                    organization: enquiry.organization,
                    role_title: enquiry.role_title,
                    region: enquiry.region,
                    country: enquiry.country,
                    city: enquiry.city,
                    website: enquiry.website,
                    instagram: enquiry.instagram,
                    tiktok: enquiry.tiktok,
                    preferred_dates: enquiry.preferred_dates,
                    estimated_participants: enquiry.estimated_participants,
                    message: enquiry.message,
                  }}
                  includeStatusSlot={
                    <div>
                      <label className="admin-label" htmlFor="e-status">Pipeline status *</label>
                      <select id="e-status" name="status" defaultValue={enquiry.status} className="admin-input">
                        {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </div>
                  }
                />
                <div className="sm:col-span-2">
                  <label className="admin-label" htmlFor="e-next-action">Next action due (date &amp; time)</label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input id="e-next-action" name="next_action_date" type="date" aria-label="Next action date" defaultValue={enquiry.next_action_date ?? ""} className="admin-input" />
                    <select id="e-next-action-time" name="next_action_time" aria-label="Next action time" defaultValue={enquiry.next_action_time ?? ""} className="admin-input">
                      <option value="">No time</option>
                      {NEXT_ACTION_TIME_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}
            <button type="submit" className="btn btn-primary btn-sm mt-5">Save enquiry</button>
          </form>

          <ContactEmails messages={emails} composeHref={`/admin/emails/new?contact=enquiry:${enquiry.id}`} />

          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Internal notes</h2>
            <form action={addContactNote} encType="multipart/form-data" className="mt-4">
              <input type="hidden" name="source" value="enquiry" />
              <input type="hidden" name="id" value={enquiry.id} />
              <textarea name="body" rows={3} required maxLength={2000} placeholder="Add a note about this contact..." className="admin-input" />
              <div className="mt-3">
                <label className="admin-label" htmlFor="enquiry-note-attachments">Attachments (optional)</label>
                <input
                  id="enquiry-note-attachments"
                  name="attachments"
                  type="file"
                  multiple
                  accept={NOTE_ATTACHMENT_ACCEPT}
                  className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy"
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
                  <p className="mt-2 text-xs text-muted">
                    {note.author_email ?? "Staff"} · {formatDateTime(note.created_at)}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6 xl:col-span-4">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Assignment</h2>
            {context.role === "admin" ? (
              <>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  All enquiries and contacts start visible to admin only. Assign to one staff member so only admin and that staff member can see and work on this record.
                </p>
                <p className="mt-3 text-sm font-600 text-navy">
                  Current: {assignedStaffEmail ? `Admin + ${assignedStaffEmail}` : "Admin only"}
                </p>
                <div className="mt-3">
                  <EnquiryAssignForm
                    enquiryId={enquiry.id}
                    assignedStaffId={enquiry.assigned_staff_id}
                    staffList={staffList}
                    returnTo="detail"
                  />
                </div>
                {staffList.filter((member) => member.active).length === 0 && (
                  <p className="mt-2 text-xs text-muted">No active staff accounts yet. Create one under Staff first.</p>
                )}
              </>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-navy">
                This record is assigned to you. Only admin and you can see it.
              </p>
            )}
          </section>
          <section className="rounded-2xl border border-line bg-white p-5 text-sm shadow-soft">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Record info</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div><dt className="font-700 text-muted">Enquiry ID</dt><dd className="break-all font-mono text-navy">{enquiry.id}</dd></div>
              <div><dt className="font-700 text-muted">Source</dt><dd className="text-navy">{SOURCE_LABELS[enquiry.entry_source ?? "website"] ?? "Website form"}</dd></div>
              {enquiry.created_by_email && <div><dt className="font-700 text-muted">Added by</dt><dd className="break-all text-navy">{enquiry.created_by_email}</dd></div>}
              <div><dt className="font-700 text-muted">Created</dt><dd className="text-navy">{formatDateTime(enquiry.created_at)}</dd></div>
              <div><dt className="font-700 text-muted">Locale</dt><dd className="text-navy">{enquiry.locale ?? "en"}</dd></div>
              <div><dt className="font-700 text-muted">Participant estimate</dt><dd className="text-navy">{enquiry.estimated_participants ? (enquiry.estimated_participants >= 100 ? "100+" : enquiry.estimated_participants) : "—"}</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
