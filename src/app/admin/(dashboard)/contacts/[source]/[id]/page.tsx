import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Mail,
  MessageCircle,
  Paperclip,
  Phone,
  Save,
  Trash2,
  UserRound,
} from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  getContactNotes,
  getScopedEnquiry,
  getScopedTester,
  getStaffCountryOptions,
  getStaffList,
} from "@/lib/admin-crm";
import { getContactEmails } from "@/lib/email-log";
import { getAdminBrands } from "@/lib/data";
import { getEventOptions } from "@/lib/brand-portal";
import { getRegions } from "@/lib/regions";
import { formatDateTime } from "@/lib/format";
import { NEXT_ACTION_TIME_OPTIONS } from "@/lib/next-action";
import { addContactNote, archiveEnquiry, deleteEnquiry, updateEnquiry } from "@/actions/admin-enquiries";
import { deleteTester, updateTester } from "@/actions/testers";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import ContactFields from "@/components/admin/ContactFields";
import EnquiryAssignForm from "@/components/admin/EnquiryAssignForm";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminAlert from "@/components/admin/AdminAlert";
import { isEnquiryActionNeeded } from "@/lib/action-highlight";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Contact", robots: { index: false, follow: false } };

const STATUS_OPTIONS = [
  ["new", "Not done"],
  ["in_progress", "In progress"],
  ["done", "Done"],
  ["archived", "Archived"],
] as const;

const NOTE_ATTACHMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx,.zip";
const NOTE_ERRORS: Record<string, string> = {
  body: "Write a note before saving.",
  attachment: "Attachments must be up to 5 files and 10 MB total. Allowed: PDF, images, Word, Excel, CSV, TXT or ZIP.",
  save: "Could not save the note. Please try again.",
};

function whatsappHref(value: string): string {
  return `https://wa.me/${value.replace(/[^\d]/g, "")}`;
}

export default async function AdminContactProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ source: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireStaffContext();
  const [{ source, id }, query] = await Promise.all([params, searchParams]);
  if (source !== "enquiry" && source !== "tester") notFound();

  if (source === "enquiry") {
    const enquiry = await getScopedEnquiry(context, id);
    if (!enquiry) notFound();
    const [notes, regions, countryOptions, emails, staffList] = await Promise.all([
      getContactNotes("enquiry", id),
      getRegions(),
      getStaffCountryOptions(),
      getContactEmails("enquiry", id, 50, context),
      context.role === "admin" ? getStaffList() : Promise.resolve([]),
    ]);
    const isWebsite = (enquiry.entry_source ?? "website") === "website";
    const assignedEmail = enquiry.assigned_staff_id
      ? staffList.find((member) => member.id === enquiry.assigned_staff_id)?.email ?? "Staff"
      : null;
    const needsAction = isEnquiryActionNeeded(enquiry);
    const originalDetails = [
      ["Type", enquiry.type],
      ["Contact name", enquiry.contact_name],
      ["Email", enquiry.email],
      ["Phone", enquiry.phone],
      ["WhatsApp", enquiry.whatsapp],
      ["WeChat", enquiry.wechat],
      ["Zalo", enquiry.zalo],
      ["Organization", enquiry.organization],
      ["Role", enquiry.role_title],
      ["Location", [enquiry.city, enquiry.country].filter(Boolean).join(", ")],
      ["Region", enquiry.region],
      ["Website", enquiry.website],
      ["Instagram", enquiry.instagram],
      ["TikTok", enquiry.tiktok],
      ["Preferred dates", enquiry.preferred_dates],
      ["Participants", enquiry.estimated_participants ? (enquiry.estimated_participants >= 100 ? "100+" : String(enquiry.estimated_participants)) : null],
    ].filter(([, value]) => value);
    const canFill = {
      phone: !enquiry.phone,
      whatsapp: !enquiry.whatsapp,
      wechat: !enquiry.wechat,
      zalo: !enquiry.zalo,
      website: !enquiry.website,
      instagram: !enquiry.instagram,
      tiktok: !enquiry.tiktok,
    };
    const hasFillable =
      canFill.phone || canFill.whatsapp || canFill.wechat || canFill.zalo || canFill.website || canFill.instagram || canFill.tiktok;

    const timeline = [
      {
        kind: "form" as const,
        at: enquiry.created_at,
        title: isWebsite ? "Website form submitted" : "Contact created manually",
        body: enquiry.message,
      },
      ...notes.map((note) => ({
        kind: "note" as const,
        at: note.created_at,
        title: `Internal note by ${note.author_email ?? "staff"}`,
        body: note.body,
        attachments: note.attachments,
      })),
      ...emails.map((email) => ({
        kind: "email" as const,
        at: email.created_at,
        title: `${email.direction === "inbound" ? "Email received" : "Email sent"} — ${email.subject || "(No subject)"}`,
        body: email.body_text ?? "",
        emailId: email.id,
        direction: email.direction,
      })),
    ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

    return (
      <div className="space-y-6">
        <AdminPageHeader
          back={{ href: "/admin/contacts", label: "Back to contacts" }}
          eyebrow={`${enquiry.type} contact${isWebsite ? " · website enquiry" : ""}`}
          title={enquiry.contact_name}
          description={`${enquiry.organization ? `${enquiry.organization} · ` : ""}${[enquiry.city, enquiry.country].filter(Boolean).join(", ") || "Location not specified"} · created ${formatDateTime(enquiry.created_at)}`}
          actions={
            <>
              {enquiry.email && (
                <a href={`mailto:${enquiry.email}`} className="btn btn-secondary btn-sm"><Mail size={15} /> Email</a>
              )}
              {enquiry.phone && (
                <a href={`tel:${enquiry.phone}`} className="btn btn-secondary btn-sm"><Phone size={15} /> Call</a>
              )}
              {enquiry.whatsapp && (
                <a href={whatsappHref(enquiry.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm"><MessageCircle size={15} /> WhatsApp</a>
              )}
              {enquiry.email && (
                <Link href={`/admin/emails/new?contact=enquiry:${enquiry.id}`} className="btn btn-primary btn-sm"><Mail size={15} /> Send email</Link>
              )}
              <a href="#add-note" className="btn btn-secondary btn-sm">Add note</a>
            </>
          }
        />

        {query.saved && <AdminAlert tone="success">Contact saved.</AdminAlert>}
        {query.assigned && <AdminAlert tone="success">Assignment saved.</AdminAlert>}
        {query.archived && <AdminAlert tone="success">Enquiry archived.</AdminAlert>}
        {query.restored && <AdminAlert tone="success">Enquiry restored to Done.</AdminAlert>}
        {query.note_added && <AdminAlert tone="success">Note added.</AdminAlert>}
        {query.note_error && <AdminAlert tone="error">{NOTE_ERRORS[String(query.note_error)] ?? NOTE_ERRORS.save}</AdminAlert>}
        {query.error && (
          <AdminAlert tone="error">
            {query.error === "participants"
              ? "Participant estimate must be between 10 and 100 (100 displays as 100+)."
              : query.error === "scope"
                ? "This location is outside your assigned scope."
                : query.error === "archive"
                  ? "Archive the contact from the Done status instead."
                  : "Could not save. Please check the fields and try again."}
          </AdminAlert>
        )}

        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            <section className={`rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6 ${needsAction ? "needs-action" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-800 uppercase text-navy">Pipeline &amp; internal fields</h2>
                  <p className="mt-1 text-xs text-muted">Update owner, status, next action and allowed contact fields without leaving this page.</p>
                </div>
                {enquiry.status === "done" && (
                  <form action={archiveEnquiry}>
                    <input type="hidden" name="id" value={enquiry.id} />
                    <input type="hidden" name="return" value="detail" />
                    <button type="submit" className="btn btn-secondary btn-sm">Archive</button>
                  </form>
                )}
              </div>

              <form action={updateEnquiry} className="mt-5 space-y-5">
                <input type="hidden" name="id" value={enquiry.id} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="admin-label" htmlFor="cp-status">Pipeline status *</label>
                    <select id="cp-status" name="status" defaultValue={enquiry.status} className="admin-input">
                      {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="admin-label" htmlFor="cp-role">Role / position</label>
                    <input id="cp-role" name="role_title" maxLength={160} defaultValue={enquiry.role_title ?? ""} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label" htmlFor="cp-next-date">Next action date</label>
                    <input id="cp-next-date" name="next_action_date" type="date" defaultValue={enquiry.next_action_date ?? ""} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label" htmlFor="cp-next-time">Next action time</label>
                    <select id="cp-next-time" name="next_action_time" defaultValue={enquiry.next_action_time ?? ""} className="admin-input">
                      <option value="">No time</option>
                      {NEXT_ACTION_TIME_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </div>
                  {isWebsite && hasFillable && (
                    <>
                      {canFill.phone && <div><label className="admin-label" htmlFor="cp-phone">Add phone</label><input id="cp-phone" name="phone" type="tel" maxLength={50} className="admin-input" /></div>}
                      {canFill.whatsapp && <div><label className="admin-label" htmlFor="cp-whatsapp">Add WhatsApp</label><input id="cp-whatsapp" name="whatsapp" type="tel" maxLength={50} className="admin-input" /></div>}
                      {canFill.wechat && <div><label className="admin-label" htmlFor="cp-wechat">Add WeChat</label><input id="cp-wechat" name="wechat" maxLength={100} className="admin-input" /></div>}
                      {canFill.zalo && <div><label className="admin-label" htmlFor="cp-zalo">Add Zalo</label><input id="cp-zalo" name="zalo" maxLength={100} className="admin-input" /></div>}
                      {canFill.website && <div><label className="admin-label" htmlFor="cp-website">Add website</label><input id="cp-website" name="website" maxLength={300} className="admin-input" /></div>}
                      {canFill.instagram && <div><label className="admin-label" htmlFor="cp-instagram">Add Instagram</label><input id="cp-instagram" name="instagram" maxLength={200} className="admin-input" /></div>}
                      {canFill.tiktok && <div><label className="admin-label" htmlFor="cp-tiktok">Add TikTok</label><input id="cp-tiktok" name="tiktok" maxLength={200} className="admin-input" /></div>}
                    </>
                  )}
                </div>
                {!isWebsite && (
                  <ContactFields
                    variant="edit"
                    idPrefix="cp"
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
                  />
                )}
                <button type="submit" className="btn btn-primary btn-sm"><Save size={15} /> Save contact</button>
              </form>

              {isWebsite && (
                <details className="mt-5 rounded-xl border border-line bg-ice/40 p-4">
                  <summary className="cursor-pointer font-display text-sm font-700 uppercase tracking-[0.06em] text-navy">
                    Original website submission
                  </summary>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    {originalDetails.map(([label, value]) => (
                      <div key={label as string}>
                        <dt className="text-xs font-700 uppercase tracking-[0.08em] text-muted">{label}</dt>
                        <dd className="mt-0.5 break-words text-navy">{value}</dd>
                      </div>
                    ))}
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Message</dt>
                      <dd className="mt-1 whitespace-pre-wrap rounded-xl bg-white p-4 leading-relaxed text-navy">{enquiry.message}</dd>
                    </div>
                  </dl>
                </details>
              )}
            </section>

            <section id="add-note" className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
              <h2 className="font-display text-xl font-800 uppercase text-navy">Add note</h2>
              <form action={addContactNote} encType="multipart/form-data" className="mt-4">
                <input type="hidden" name="source" value="enquiry" />
                <input type="hidden" name="id" value={enquiry.id} />
                <textarea name="body" rows={3} required maxLength={2000} placeholder="Write an internal note..." className="admin-input" />
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <input name="attachments" type="file" multiple accept={NOTE_ATTACHMENT_ACCEPT} className="min-w-0 flex-1 text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy" />
                  <button type="submit" className="btn btn-primary btn-sm">Save note</button>
                </div>
              </form>
            </section>

            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
              <h2 className="font-display text-xl font-800 uppercase text-navy">Timeline</h2>
              <p className="mt-1 text-xs text-muted">Form submission, notes and emails in one chronological feed.</p>
              <div className="mt-4 space-y-3">
                {timeline.map((item, index) => (
                  <article key={`${item.kind}-${item.at}-${index}`} className="rounded-xl border border-line p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-700 text-navy">
                        {item.kind === "email" ? (
                          item.direction === "inbound" ? <ArrowDownLeft size={15} className="text-emerald-600" /> : <ArrowUpRight size={15} className="text-brand-ink" />
                        ) : item.kind === "note" ? (
                          <MessageCircle size={15} className="text-amber-600" />
                        ) : (
                          <UserRound size={15} className="text-brand-ink" />
                        )}
                        {item.kind === "email" && item.emailId ? (
                          <Link href={`/admin/emails/${item.emailId}`} className="hover:text-brand-ink hover:underline">{item.title}</Link>
                        ) : (
                          item.title
                        )}
                      </span>
                      <span className="text-xs text-muted">{formatDateTime(item.at)}</span>
                    </div>
                    {item.body && <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-muted">{item.body}</p>}
                    {item.kind === "note" && item.attachments && item.attachments.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {item.attachments.map((attachment) => (
                          <a key={attachment.id} href={`/api/note-attachments/${attachment.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-ice px-3 py-1 text-xs font-600 text-navy hover:bg-mist">
                            <Paperclip size={12} /> {attachment.filename}
                          </a>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          </div>

          <aside className="space-y-4 xl:col-span-4">
            {context.role === "admin" && (
              <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                <h2 className="font-display text-lg font-800 uppercase text-navy">Ownership</h2>
                <p className="mt-1 text-xs text-muted">Current: {assignedEmail ? `Admin + ${assignedEmail}` : "Admin only"}</p>
                <div className="mt-3">
                  <EnquiryAssignForm enquiryId={enquiry.id} assignedStaffId={enquiry.assigned_staff_id} staffList={staffList} returnTo="detail" />
                </div>
              </section>
            )}
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <h2 className="font-display text-lg font-800 uppercase text-navy">Contact summary</h2>
              <dl className="mt-3 space-y-2 text-xs">
                <div><dt className="font-700 text-muted">Email</dt><dd className="break-all text-navy">{enquiry.email}</dd></div>
                <div><dt className="font-700 text-muted">Phone</dt><dd className="text-navy">{enquiry.phone || "—"}</dd></div>
                <div><dt className="font-700 text-muted">WhatsApp</dt><dd className="text-navy">{enquiry.whatsapp || "—"}</dd></div>
                <div><dt className="font-700 text-muted">Type</dt><dd className="capitalize text-navy">{enquiry.type}</dd></div>
                <div><dt className="font-700 text-muted">Source</dt><dd className="text-navy">{isWebsite ? "Website form" : enquiry.entry_source}</dd></div>
                <div><dt className="font-700 text-muted">Language</dt><dd className="text-navy">{enquiry.locale ?? "en"}</dd></div>
              </dl>
              {context.role === "admin" && enquiry.type === "brand" && (
                <Link href={`/admin/brands/new?enquiry=${enquiry.id}`} className="btn btn-secondary btn-sm mt-4 w-full">Create brand page</Link>
              )}
            </section>
            {context.role === "admin" && (
              <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-soft">
                <h2 className="font-display text-lg font-800 uppercase text-red-700">Danger zone</h2>
                <form action={deleteEnquiry} className="mt-3">
                  <input type="hidden" name="id" value={enquiry.id} />
                  <ConfirmSubmitButton message={`Delete contact ${enquiry.contact_name}? This cannot be undone.`} ariaLabel="Delete contact" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-600 text-red-600 hover:bg-red-50">
                    <Trash2 size={14} /> Delete contact
                  </ConfirmSubmitButton>
                </form>
              </section>
            )}
          </aside>
        </div>
      </div>
    );
  }

  // Tester profile
  const tester = await getScopedTester(context, id);
  if (!tester) notFound();
  const [notes, brands, events, emails, regions] = await Promise.all([
    getContactNotes("tester", id),
    getAdminBrands(),
    getEventOptions(),
    getContactEmails("tester", id, 50, context),
    getRegions(),
  ]);
  const timeline = [
    {
      kind: "form" as const,
      at: tester.created_at,
      title: "Tester form submitted",
      body: `Brands tested: ${tester.brand_ids.length}`,
    },
    ...notes.map((note) => ({
      kind: "note" as const,
      at: note.created_at,
      title: `Internal note by ${note.author_email ?? "staff"}`,
      body: note.body,
      attachments: note.attachments,
    })),
    ...emails.map((email) => ({
      kind: "email" as const,
      at: email.created_at,
      title: `${email.direction === "inbound" ? "Email received" : "Email sent"} — ${email.subject || "(No subject)"}`,
      body: email.body_text ?? "",
      emailId: email.id,
      direction: email.direction,
    })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return (
    <div className="space-y-6">
      <AdminPageHeader
        back={{ href: "/admin/contacts?tab=tester", label: "Back to testers" }}
        eyebrow="Tester contact"
        title={tester.full_name}
        description={`${[tester.city, tester.country].filter(Boolean).join(", ")} · created ${formatDateTime(tester.created_at)}`}
        actions={
          <>
            {tester.email && <a href={`mailto:${tester.email}`} className="btn btn-secondary btn-sm"><Mail size={15} /> Email</a>}
            {tester.phone && <a href={`tel:${tester.phone}`} className="btn btn-secondary btn-sm"><Phone size={15} /> Call</a>}
            {tester.email && <Link href={`/admin/emails/new?contact=tester:${tester.id}`} className="btn btn-primary btn-sm"><Mail size={15} /> Send email</Link>}
            <a href="#add-note" className="btn btn-secondary btn-sm">Add note</a>
          </>
        }
      />
      {query.saved && <AdminAlert tone="success">Tester saved.</AdminAlert>}
      {query.note_added && <AdminAlert tone="success">Note added.</AdminAlert>}
      {query.note_error && <AdminAlert tone="error">{NOTE_ERRORS[String(query.note_error)] ?? NOTE_ERRORS.save}</AdminAlert>}
      {query.error && (
        <AdminAlert tone="error">
          {query.error === "email"
            ? "Enter a valid email address."
            : query.error === "brands"
              ? "Select at least one valid brand."
              : query.error === "event"
                ? "Select a valid event."
                : query.error === "phone"
                  ? "Phone number is too long (40 characters max)."
                  : "Check the tester fields and try again."}
        </AdminAlert>
      )}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Contact details</h2>
            <form action={updateTester} className="mt-4 space-y-4">
              <input type="hidden" name="id" value={tester.id} />
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="admin-label" htmlFor="tp-name">Full name *</label><input id="tp-name" name="full_name" required defaultValue={tester.full_name} className="admin-input" /></div>
                <div><label className="admin-label" htmlFor="tp-email">Email *</label><input id="tp-email" name="email" type="email" required defaultValue={tester.email} className="admin-input" /></div>
                <div><label className="admin-label" htmlFor="tp-phone">Phone</label><input id="tp-phone" name="phone" type="tel" maxLength={40} defaultValue={tester.phone ?? ""} className="admin-input" /></div>
                <div><label className="admin-label" htmlFor="tp-region">Region</label><select id="tp-region" name="region" defaultValue={tester.region ?? ""} className="admin-input"><option value="">Not specified</option>{regions.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}</select></div>
                <div><label className="admin-label" htmlFor="tp-country">Country *</label><input id="tp-country" name="country" required defaultValue={tester.country} className="admin-input" /></div>
                <div><label className="admin-label" htmlFor="tp-city">City *</label><input id="tp-city" name="city" required defaultValue={tester.city} className="admin-input" /></div>
                <div className="sm:col-span-2">
                  <label className="admin-label" htmlFor="tp-event">Event</label>
                  <select id="tp-event" name="event_id" defaultValue={tester.event_id ?? ""} className="admin-input">
                    <option value="">Not specified</option>
                    {events.map((event) => <option key={event.id} value={event.id}>{event.title} - {event.city}, {event.country}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <span className="admin-label">Brands tested *</span>
                  <div className="mt-1.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {brands.map((brand) => (
                      <label key={brand.id} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3 py-2.5 text-sm font-500 text-navy hover:bg-ice">
                        <input type="checkbox" name="brand_ids" value={brand.id} defaultChecked={(tester.brand_ids ?? []).includes(brand.id)} className="h-4 w-4 accent-[#52b1e8]" />
                        {brand.name}
                      </label>
                    ))}
                  </div>
                </div>
                <label className="flex cursor-pointer items-center gap-3 text-sm text-muted sm:col-span-2">
                  <input type="checkbox" name="consent_marketing" value="yes" defaultChecked={tester.consent_marketing} className="h-4 w-4 accent-[#52b1e8]" />
                  Marketing consent given
                </label>
              </div>
              <button type="submit" className="btn btn-primary btn-sm"><Save size={15} /> Save contact</button>
            </form>
          </section>
          <section id="add-note" className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Add note</h2>
            <form action={addContactNote} encType="multipart/form-data" className="mt-4">
              <input type="hidden" name="source" value="tester" />
              <input type="hidden" name="id" value={tester.id} />
              <textarea name="body" rows={3} required maxLength={2000} placeholder="Write an internal note..." className="admin-input" />
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <input name="attachments" type="file" multiple accept={NOTE_ATTACHMENT_ACCEPT} className="min-w-0 flex-1 text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy" />
                <button type="submit" className="btn btn-primary btn-sm">Save note</button>
              </div>
            </form>
          </section>
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Timeline</h2>
            <div className="mt-4 space-y-3">
              {timeline.map((item, index) => (
                <article key={`${item.kind}-${item.at}-${index}`} className="rounded-xl border border-line p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-700 text-navy">
                      {item.kind === "email" ? (item.direction === "inbound" ? <ArrowDownLeft size={15} className="text-emerald-600" /> : <ArrowUpRight size={15} className="text-brand-ink" />) : item.kind === "note" ? <MessageCircle size={15} className="text-amber-600" /> : <UserRound size={15} className="text-brand-ink" />}
                      {item.kind === "email" && item.emailId ? <Link href={`/admin/emails/${item.emailId}`} className="hover:text-brand-ink hover:underline">{item.title}</Link> : item.title}
                    </span>
                    <span className="text-xs text-muted">{formatDateTime(item.at)}</span>
                  </div>
                  {item.body && <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-muted">{item.body}</p>}
                  {item.kind === "note" && item.attachments && item.attachments.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {item.attachments.map((attachment) => <a key={attachment.id} href={`/api/note-attachments/${attachment.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-ice px-3 py-1 text-xs font-600 text-navy"><Paperclip size={12} /> {attachment.filename}</a>)}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
        <aside className="space-y-4 xl:col-span-4">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <h2 className="font-display text-lg font-800 uppercase text-navy">Contact summary</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div><dt className="font-700 text-muted">Email</dt><dd className="break-all text-navy">{tester.email}</dd></div>
              <div><dt className="font-700 text-muted">Phone</dt><dd className="text-navy">{tester.phone || "—"}</dd></div>
              <div><dt className="font-700 text-muted">Location</dt><dd className="text-navy">{[tester.city, tester.country].filter(Boolean).join(", ")}</dd></div>
              <div><dt className="font-700 text-muted">Marketing consent</dt><dd className="text-navy">{tester.consent_marketing ? "Yes" : "No"}</dd></div>
              <div><dt className="font-700 text-muted">Language</dt><dd className="text-navy">{tester.locale ?? "en"}</dd></div>
            </dl>
          </section>
          {context.role === "admin" && (
            <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-soft">
              <h2 className="font-display text-lg font-800 uppercase text-red-700">Danger zone</h2>
              <form action={deleteTester} className="mt-3">
                <input type="hidden" name="id" value={tester.id} />
                <ConfirmSubmitButton message={`Delete tester ${tester.full_name}? This cannot be undone.`} ariaLabel="Delete tester" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-600 text-red-600 hover:bg-red-50">
                  <Trash2 size={14} /> Delete contact
                </ConfirmSubmitButton>
              </form>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
