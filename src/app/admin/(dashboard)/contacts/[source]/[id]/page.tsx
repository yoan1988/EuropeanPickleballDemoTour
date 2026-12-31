import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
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
import NextActionQuickForm from "@/components/admin/NextActionQuickForm";
import {
  addContactNote,
  archiveEnquiry,
  deleteEnquiry,
  restoreEnquiry,
  updateEnquiry,
} from "@/actions/admin-enquiries";
import { deleteTester, updateTester } from "@/actions/testers";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import ContactFields from "@/components/admin/ContactFields";
import EnquiryAssignForm from "@/components/admin/EnquiryAssignForm";
import AdminAlert from "@/components/admin/AdminAlert";
import AdminTabs from "@/components/admin/AdminTabs";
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
function ChannelChip({ icon, label, href }: { icon: React.ReactNode; label: string; href?: string }) {
  const className = "inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-600 text-navy transition-colors hover:border-brand/50";
  return href ? (
    <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noopener noreferrer" : undefined} className={className}>
      {icon} {label}
    </a>
  ) : (
    <span className={className}>{icon} {label}</span>
  );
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
  const pick = (key: string) => {
    const value = query[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  const tab = pick("tab") === "activity" ? "activity" : "overview";
  const activityFilter = ["all", "emails", "notes", "system"].includes(pick("filter")) ? pick("filter") : "all";

  // ---------------- Enquiry / club / brand / player contact ----------------
  if (source === "enquiry") {
    const enquiry = await getScopedEnquiry(context, id);
    if (!enquiry) notFound();
    const [notes, regions, countryOptions, emails, staffList] = await Promise.all([
      getContactNotes("enquiry", id),
      getRegions(),
      getStaffCountryOptions(),
      getContactEmails("enquiry", id, 100, context),
      context.role === "admin" ? getStaffList() : Promise.resolve([]),
    ]);
    const isWebsite = (enquiry.entry_source ?? "website") === "website";
    const archived = enquiry.status === "archived";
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
    const canAddChannel = Object.values(canFill).some(Boolean);
    const allTimeline = [
      {
        kind: "system" as const,
        at: enquiry.created_at,
        title: isWebsite ? "Website form submitted" : "Contact created manually",
        body: enquiry.message,
      },
      ...notes.map((note) => ({
        kind: "notes" as const,
        at: note.created_at,
        title: `Internal note by ${note.author_email ?? "staff"}`,
        body: note.body,
        attachments: note.attachments,
      })),
      ...emails.map((email) => ({
        kind: "emails" as const,
        at: email.created_at,
        title: `${email.direction === "inbound" ? "Email received" : "Email sent"} — ${email.subject || "(No subject)"}`,
        body: email.body_text ?? "",
        emailId: email.id,
        direction: email.direction,
      })),
    ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
    const timeline = activityFilter === "all" ? allTimeline : allTimeline.filter((item) => item.kind === activityFilter);
    const counts = {
      all: allTimeline.length,
      emails: allTimeline.filter((item) => item.kind === "emails").length,
      notes: allTimeline.filter((item) => item.kind === "notes").length,
      system: allTimeline.filter((item) => item.kind === "system").length,
    };

    const contactActions = (
      <div className="flex flex-wrap items-center gap-2">
        {enquiry.email && (
          <Link href={`/admin/emails/new?contact=enquiry:${enquiry.id}`} className="btn btn-primary btn-sm">
            <Mail size={15} /> Send email
          </Link>
        )}
        <Link href={`?tab=activity#add-note`} className="btn btn-secondary btn-sm">Add note</Link>
        <Link href="#follow-up" className="btn btn-secondary btn-sm">Follow-up</Link>
        <details className="relative">
          <summary className="btn btn-secondary btn-sm list-none [&::-webkit-details-marker]:hidden">More <ChevronDown size={14} className="inline" /></summary>
          <div className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-line bg-white p-2 shadow-card">
            <Link href="#follow-up" className="block rounded-lg px-3 py-2 text-sm text-navy hover:bg-ice">Status &amp; follow-up</Link>
            {!archived && enquiry.status === "done" && (
              <form action={archiveEnquiry}>
                <input type="hidden" name="id" value={enquiry.id} />
                <input type="hidden" name="return" value="detail" />
                <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-sm text-navy hover:bg-ice">Archive contact</button>
              </form>
            )}
            {archived && (
              <form action={restoreEnquiry}>
                <input type="hidden" name="id" value={enquiry.id} />
                <input type="hidden" name="return" value="detail" />
                <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-sm font-600 text-emerald-700 hover:bg-emerald-50">Restore to Done</button>
              </form>
            )}
            {context.role === "admin" && enquiry.type === "brand" && (
              <Link href={`/admin/brands/new?enquiry=${enquiry.id}`} className="block rounded-lg px-3 py-2 text-sm text-navy hover:bg-ice">Create brand page</Link>
            )}
            {context.role === "admin" && (
              <form action={deleteEnquiry} className="mt-1 border-t border-line pt-1">
                <input type="hidden" name="id" value={enquiry.id} />
                <ConfirmSubmitButton message={`Delete contact ${enquiry.contact_name}? This cannot be undone.`} ariaLabel="Delete contact" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">
                  <Trash2 size={14} /> Delete contact
                </ConfirmSubmitButton>
              </form>
            )}
          </div>
        </details>
      </div>
    );

    return (
      <div className="pb-28 lg:pb-0">
        <header className="z-20 -mx-4 mb-5 border-b border-line bg-white/95 px-4 py-3 backdrop-blur lg:sticky lg:top-0 lg:mx-0 lg:rounded-2xl lg:border lg:px-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <Link href="/admin/contacts" className="text-xs font-600 text-muted hover:text-brand-ink">← Back to contacts</Link>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h1 className="font-display text-3xl font-800 uppercase leading-none text-navy">{enquiry.contact_name}</h1>
                <span className="rounded-full bg-ice px-2.5 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.06em] text-brand-ink">{enquiry.type}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.06em] ${archived ? "bg-ice text-muted" : enquiry.status === "done" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>{STATUS_OPTIONS.find(([value]) => value === enquiry.status)?.[1] ?? enquiry.status}</span>
                {isWebsite && <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.06em] text-brand-ink">Website enquiry</span>}
              </div>
              <p className="mt-1 text-xs text-muted">
                {[enquiry.organization, [enquiry.city, enquiry.country].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || "—"} · created {formatDateTime(enquiry.created_at)}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {enquiry.email && <ChannelChip icon={<Mail size={13} />} label={enquiry.email} href={`mailto:${enquiry.email}`} />}
                {enquiry.phone && <ChannelChip icon={<Phone size={13} />} label={enquiry.phone} href={`tel:${enquiry.phone}`} />}
                {enquiry.whatsapp && <ChannelChip icon={<MessageCircle size={13} />} label="WhatsApp" href={whatsappHref(enquiry.whatsapp)} />}
              </div>
            </div>
            <div className="hidden lg:block">{contactActions}</div>
          </div>
          <div className="mt-3 lg:hidden">{contactActions}</div>
        </header>

        <div className="space-y-5">
          <AdminTabs
            ariaLabel="Contact sections"
            tabs={[
              { href: `?tab=overview`, label: "Overview", active: tab === "overview" },
              { href: `?tab=activity`, label: `Activity (${counts.all})`, active: tab === "activity" },
            ]}
          />
          {pick("saved") && <AdminAlert tone="success">Contact saved.</AdminAlert>}
          {pick("assigned") && <AdminAlert tone="success">Assignment saved.</AdminAlert>}
          {pick("archived") && <AdminAlert tone="success">Contact archived.</AdminAlert>}
          {pick("restored") && <AdminAlert tone="success">Contact restored to Done.</AdminAlert>}
          {pick("note_added") && <AdminAlert tone="success">Note added.</AdminAlert>}
          {pick("note_error") && <AdminAlert tone="error">{NOTE_ERRORS[pick("note_error")] ?? NOTE_ERRORS.save}</AdminAlert>}
          {pick("error") && (
            <AdminAlert tone="error">
              {pick("error") === "participants"
                ? "Participant estimate must be between 10 and 100 (100 displays as 100+)."
                : pick("error") === "scope"
                  ? "This location is outside your assigned scope."
                  : pick("error") === "archive"
                    ? "Archive the contact from the Done status instead."
                    : "Could not save. Please check the fields and try again."}
            </AdminAlert>
          )}

          {tab === "overview" ? (
            <div className="grid gap-5 xl:grid-cols-12">
              <div className="space-y-5 xl:col-span-8">
                <section id="follow-up" className={`scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-soft ${needsAction ? "needs-action" : ""}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-800 uppercase text-navy">Follow-up &amp; contact details</h2>
                      <p className="mt-1 text-xs text-muted">Status, next action and allowed channels. Only empty channels can be filled for website enquiries.</p>
                    </div>
                    {archived && (
                      <form action={restoreEnquiry}>
                        <input type="hidden" name="id" value={enquiry.id} />
                        <input type="hidden" name="return" value="detail" />
                        <button type="submit" className="btn btn-primary btn-sm">Restore to Done</button>
                      </form>
                    )}
                  </div>
                  <form action={updateEnquiry} className="mt-4 space-y-4">
                    <input type="hidden" name="id" value={enquiry.id} />
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
                      <NextActionQuickForm
                        dateName="next_action_date"
                        timeName="next_action_time"
                        defaultDate={enquiry.next_action_date ?? ""}
                        defaultTime={enquiry.next_action_time ?? ""}
                        idPrefix="cp"
                      />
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
                    {isWebsite && canAddChannel && (
                      <details className="rounded-xl border border-line bg-ice/40 p-3.5">
                        <summary className="cursor-pointer font-display text-xs font-700 uppercase tracking-[0.08em] text-brand-ink">+ Add missing contact channel</summary>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          {canFill.phone && <div><label className="admin-label" htmlFor="cp-phone">Phone</label><input id="cp-phone" name="phone" type="tel" maxLength={50} className="admin-input" /></div>}
                          {canFill.whatsapp && <div><label className="admin-label" htmlFor="cp-whatsapp">WhatsApp</label><input id="cp-whatsapp" name="whatsapp" type="tel" maxLength={50} className="admin-input" /></div>}
                          {canFill.wechat && <div><label className="admin-label" htmlFor="cp-wechat">WeChat</label><input id="cp-wechat" name="wechat" maxLength={100} className="admin-input" /></div>}
                          {canFill.zalo && <div><label className="admin-label" htmlFor="cp-zalo">Zalo</label><input id="cp-zalo" name="zalo" maxLength={100} className="admin-input" /></div>}
                          {canFill.website && <div><label className="admin-label" htmlFor="cp-website">Website</label><input id="cp-website" name="website" maxLength={300} className="admin-input" /></div>}
                          {canFill.instagram && <div><label className="admin-label" htmlFor="cp-instagram">Instagram</label><input id="cp-instagram" name="instagram" maxLength={200} className="admin-input" /></div>}
                          {canFill.tiktok && <div><label className="admin-label" htmlFor="cp-tiktok">TikTok</label><input id="cp-tiktok" name="tiktok" maxLength={200} className="admin-input" /></div>}
                        </div>
                      </details>
                    )}
                    <button type="submit" className="btn btn-primary btn-sm"><Save size={15} /> Save contact</button>
                  </form>

                  {isWebsite && (
                    <details className="mt-4 rounded-xl border border-line bg-ice/40 p-4">
                      <summary className="cursor-pointer font-display text-sm font-700 uppercase tracking-[0.06em] text-navy">Original website submission</summary>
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
              </div>

              <aside className="space-y-4 xl:col-span-4">
                {context.role === "admin" && (
                  <section id="ownership" className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                    <h2 className="font-display text-lg font-800 uppercase text-navy">Ownership</h2>
                    <p className="mt-1 text-xs text-muted">Current: {assignedEmail ? `Admin + ${assignedEmail}` : "Admin only"}</p>
                    <div className="mt-3">
                      <EnquiryAssignForm enquiryId={enquiry.id} assignedStaffId={enquiry.assigned_staff_id} staffList={staffList} returnTo="detail" />
                    </div>
                  </section>
                )}
                <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                  <h2 className="font-display text-lg font-800 uppercase text-navy">Channels</h2>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {enquiry.email && <ChannelChip icon={<Mail size={13} />} label={enquiry.email} href={`mailto:${enquiry.email}`} />}
                    {enquiry.phone && <ChannelChip icon={<Phone size={13} />} label={enquiry.phone} href={`tel:${enquiry.phone}`} />}
                    {enquiry.whatsapp && <ChannelChip icon={<MessageCircle size={13} />} label="WhatsApp" href={whatsappHref(enquiry.whatsapp)} />}
                    {enquiry.wechat && <ChannelChip icon={<MessageCircle size={13} />} label={`WeChat: ${enquiry.wechat}`} />}
                    {enquiry.zalo && <ChannelChip icon={<MessageCircle size={13} />} label={`Zalo: ${enquiry.zalo}`} />}
                    {enquiry.website && <ChannelChip icon={<span>↗</span>} label="Website" href={enquiry.website} />}
                    {enquiry.instagram && <ChannelChip icon={<span>↗</span>} label="Instagram" href={`https://instagram.com/${enquiry.instagram.replace(/^@/, "")}`} />}
                    {enquiry.tiktok && <ChannelChip icon={<span>↗</span>} label="TikTok" href={`https://tiktok.com/@${enquiry.tiktok.replace(/^@/, "")}`} />}
                    {!enquiry.phone && !enquiry.whatsapp && !enquiry.wechat && !enquiry.zalo && !enquiry.website && !enquiry.instagram && !enquiry.tiktok && (
                      <p className="text-xs text-muted">No additional channels yet. Use “+ Add missing contact channel” above.</p>
                    )}
                  </div>
                </section>
                <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                  <h2 className="font-display text-lg font-800 uppercase text-navy">About this record</h2>
                  <dl className="mt-3 space-y-2 text-xs">
                    <div><dt className="font-700 text-muted">Source</dt><dd className="capitalize text-navy">{isWebsite ? "Website form" : enquiry.entry_source}</dd></div>
                    <div><dt className="font-700 text-muted">Type</dt><dd className="capitalize text-navy">{enquiry.type}</dd></div>
                    <div><dt className="font-700 text-muted">Language</dt><dd className="text-navy">{enquiry.locale ?? "en"}</dd></div>
                    <div><dt className="font-700 text-muted">Created</dt><dd className="text-navy">{formatDateTime(enquiry.created_at)}</dd></div>
                    {enquiry.next_action_date && <div><dt className="font-700 text-muted">Next action</dt><dd className="text-navy">{enquiry.next_action_date}{enquiry.next_action_time ? ` · ${enquiry.next_action_time}` : ""}</dd></div>}
                  </dl>
                  {context.role === "admin" && enquiry.type === "brand" && (
                    <Link href={`/admin/brands/new?enquiry=${enquiry.id}`} className="btn btn-secondary btn-sm mt-3 w-full">Create brand page</Link>
                  )}
                </section>
              </aside>
            </div>
          ) : (
            <div className="grid gap-5 xl:grid-cols-12">
              <div className="space-y-5 xl:col-span-8">
                <section id="add-note" className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-soft">
                  <h2 className="font-display text-xl font-800 uppercase text-navy">Quick note</h2>
                  <form action={addContactNote} encType="multipart/form-data" className="mt-3">
                    <input type="hidden" name="source" value="enquiry" />
                    <input type="hidden" name="id" value={enquiry.id} />
                    <textarea name="body" rows={3} required maxLength={2000} placeholder="Write an internal note..." className="admin-input" />
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <input name="attachments" type="file" multiple accept={NOTE_ATTACHMENT_ACCEPT} className="min-w-0 flex-1 text-xs text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3 file:py-1.5 file:font-display file:text-[0.68rem] file:font-700 file:uppercase file:tracking-[0.06em] file:text-white" />
                      <button type="submit" className="btn btn-primary btn-sm">Save note</button>
                    </div>
                  </form>
                </section>

                <div className="flex flex-wrap items-center gap-2">
                  {(["all", "emails", "notes", "system"] as const).map((filter) => (
                    <Link
                      key={filter}
                      href={`?tab=activity&filter=${filter}`}
                      className={`rounded-lg px-3 py-1.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${activityFilter === filter ? "bg-navy text-white" : "bg-white text-navy shadow-soft hover:bg-ice"}`}
                    >
                      {filter === "all" ? "All" : filter === "emails" ? "Emails" : filter === "notes" ? "Notes" : "System"} ({counts[filter]})
                    </Link>
                  ))}
                </div>

                <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                  <h2 className="font-display text-xl font-800 uppercase text-navy">Timeline</h2>
                  <div className="mt-4 space-y-2">
                    {timeline.length === 0 && <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">No activity in this filter yet.</p>}
                    {timeline.map((item, index) => (
                      <article key={`${item.kind}-${item.at}-${index}`} className="rounded-xl border border-line p-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <span className="flex min-w-0 items-start gap-2 text-sm font-700 leading-snug text-navy">
                            <span className="mt-0.5 shrink-0">
                              {item.kind === "emails" ? (
                                item.direction === "inbound" ? <ArrowDownLeft size={15} className="text-emerald-600" /> : <ArrowUpRight size={15} className="text-brand-ink" />
                              ) : item.kind === "notes" ? (
                                <MessageCircle size={15} className="text-amber-600" />
                              ) : (
                                <UserRound size={15} className="text-brand-ink" />
                              )}
                            </span>
                            {item.kind === "emails" && item.emailId ? (
                              <Link href={`/admin/emails/${item.emailId}`} className="min-w-0 hover:text-brand-ink hover:underline">{item.title}</Link>
                            ) : (
                              <span className="min-w-0">{item.title}</span>
                            )}
                          </span>
                          <span className="shrink-0 text-[0.65rem] text-muted">{formatDateTime(item.at)}</span>
                        </div>
                        {item.body && <p className="mt-1.5 line-clamp-2 whitespace-pre-wrap text-xs leading-relaxed text-muted">{item.body}</p>}
                        {item.kind === "notes" && item.attachments && item.attachments.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {item.attachments.map((attachment) => (
                              <a key={attachment.id} href={`/api/note-attachments/${attachment.id}`} className="inline-flex items-center gap-1 rounded-full bg-ice px-2.5 py-0.5 text-[0.68rem] font-600 text-navy"><Paperclip size={11} /> {attachment.filename}</a>
                            ))}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              </div>
              <aside className="space-y-4 xl:col-span-4">
                <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                  <h2 className="font-display text-lg font-800 uppercase text-navy">Contact snapshot</h2>
                  <p className="mt-1 text-sm font-700 text-navy">{enquiry.contact_name}</p>
                  <p className="text-xs text-muted">{enquiry.email}</p>
                  {enquiry.phone && <p className="text-xs text-muted">{enquiry.phone}</p>}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {enquiry.email && <ChannelChip icon={<Mail size={13} />} label="Email" href={`mailto:${enquiry.email}`} />}
                    {enquiry.phone && <ChannelChip icon={<Phone size={13} />} label="Call" href={`tel:${enquiry.phone}`} />}
                    {enquiry.whatsapp && <ChannelChip icon={<MessageCircle size={13} />} label="WhatsApp" href={whatsappHref(enquiry.whatsapp)} />}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {enquiry.email && <Link href={`/admin/emails/new?contact=enquiry:${enquiry.id}`} className="btn btn-primary btn-sm">Send email</Link>}
                    <Link href="?tab=activity#add-note" className="btn btn-secondary btn-sm">Add note</Link>
                  </div>
                </section>
              </aside>
            </div>
          )}
        </div>

        {/* Mobile quick action bar */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_-12px_rgba(13,38,80,0.25)] backdrop-blur lg:hidden">
          <div className="mx-auto grid max-w-lg grid-cols-4 gap-2">
            {enquiry.email ? (
              <Link href={`/admin/emails/new?contact=enquiry:${enquiry.id}`} className="btn btn-primary btn-sm w-full px-2">Reply</Link>
            ) : <span className="btn btn-secondary btn-sm pointer-events-none w-full px-2 opacity-40">Reply</span>}
            <Link href="?tab=activity#add-note" className="btn btn-secondary btn-sm w-full px-2">Note</Link>
            <Link href="?tab=overview#follow-up" className="btn btn-secondary btn-sm w-full px-2">Follow-up</Link>
            <details className="relative">
              <summary className="btn btn-secondary btn-sm w-full list-none px-2 [&::-webkit-details-marker]:hidden">More</summary>
              <div className="absolute bottom-full right-0 z-50 mb-2 w-56 rounded-xl border border-line bg-white p-2 shadow-card">
                {!archived && enquiry.status === "done" && (
                  <form action={archiveEnquiry}><input type="hidden" name="id" value={enquiry.id} /><input type="hidden" name="return" value="detail" /><button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-sm text-navy hover:bg-ice">Archive contact</button></form>
                )}
                {archived && (
                  <form action={restoreEnquiry}><input type="hidden" name="id" value={enquiry.id} /><input type="hidden" name="return" value="detail" /><button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-sm font-600 text-emerald-700 hover:bg-emerald-50">Restore to Done</button></form>
                )}
                {context.role === "admin" && enquiry.type === "brand" && <Link href={`/admin/brands/new?enquiry=${enquiry.id}`} className="block rounded-lg px-3 py-2 text-sm text-navy hover:bg-ice">Create brand page</Link>}
                {context.role === "admin" && (
                  <form action={deleteEnquiry} className="mt-1 border-t border-line pt-1"><input type="hidden" name="id" value={enquiry.id} /><ConfirmSubmitButton message={`Delete contact ${enquiry.contact_name}? This cannot be undone.`} ariaLabel="Delete contact" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"><Trash2 size={14} /> Delete contact</ConfirmSubmitButton></form>
                )}
              </div>
            </details>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- Tester contact ----------------
  const tester = await getScopedTester(context, id);
  if (!tester) notFound();
  const [notes, brands, events, emails, regions] = await Promise.all([
    getContactNotes("tester", id),
    getAdminBrands(),
    getEventOptions(),
    getContactEmails("tester", id, 100, context),
    getRegions(),
  ]);
  const allTimeline = [
    { kind: "system" as const, at: tester.created_at, title: "Tester form submitted", body: `Brands tested: ${tester.brand_ids.length}` },
    ...notes.map((note) => ({ kind: "notes" as const, at: note.created_at, title: `Internal note by ${note.author_email ?? "staff"}`, body: note.body, attachments: note.attachments })),
    ...emails.map((email) => ({
      kind: "emails" as const,
      at: email.created_at,
      title: `${email.direction === "inbound" ? "Email received" : "Email sent"} — ${email.subject || "(No subject)"}`,
      body: email.body_text ?? "",
      emailId: email.id,
      direction: email.direction,
    })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  const timeline = activityFilter === "all" ? allTimeline : allTimeline.filter((item) => item.kind === activityFilter);
  const counts = {
    all: allTimeline.length,
    emails: allTimeline.filter((item) => item.kind === "emails").length,
    notes: allTimeline.filter((item) => item.kind === "notes").length,
    system: allTimeline.filter((item) => item.kind === "system").length,
  };

  return (
    <div className="pb-28 lg:pb-0">
      <header className="z-20 -mx-4 mb-5 border-b border-line bg-white/95 px-4 py-3 backdrop-blur lg:sticky lg:top-0 lg:mx-0 lg:rounded-2xl lg:border lg:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href="/admin/contacts?tab=tester" className="text-xs font-600 text-muted hover:text-brand-ink">← Back to testers</Link>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-800 uppercase leading-none text-navy">{tester.full_name}</h1>
              <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.06em] text-brand-ink">Tester</span>
            </div>
            <p className="mt-1 text-xs text-muted">{[tester.city, tester.country].filter(Boolean).join(", ")} · created {formatDateTime(tester.created_at)}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {tester.email && <ChannelChip icon={<Mail size={13} />} label={tester.email} href={`mailto:${tester.email}`} />}
              {tester.phone && <ChannelChip icon={<Phone size={13} />} label={tester.phone} href={`tel:${tester.phone}`} />}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {tester.email && <Link href={`/admin/emails/new?contact=tester:${tester.id}`} className="btn btn-primary btn-sm"><Mail size={15} /> Send email</Link>}
            <Link href="?tab=activity#add-note" className="btn btn-secondary btn-sm">Add note</Link>
            <details className="relative">
              <summary className="btn btn-secondary btn-sm list-none [&::-webkit-details-marker]:hidden">More <ChevronDown size={14} className="inline" /></summary>
              <div className="absolute right-0 z-50 mt-2 w-52 rounded-xl border border-line bg-white p-2 shadow-card">
                {context.role === "admin" && (
                  <form action={deleteTester}><input type="hidden" name="id" value={tester.id} /><ConfirmSubmitButton message={`Delete tester ${tester.full_name}? This cannot be undone.`} ariaLabel="Delete tester" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"><Trash2 size={14} /> Delete contact</ConfirmSubmitButton></form>
                )}
              </div>
            </details>
          </div>
        </div>
      </header>
      <div className="space-y-5">
        <AdminTabs
          ariaLabel="Contact sections"
          tabs={[
            { href: "?tab=overview", label: "Overview", active: tab === "overview" },
            { href: "?tab=activity", label: `Activity (${counts.all})`, active: tab === "activity" },
          ]}
        />
        {pick("saved") && <AdminAlert tone="success">Tester saved.</AdminAlert>}
        {pick("note_added") && <AdminAlert tone="success">Note added.</AdminAlert>}
        {pick("note_error") && <AdminAlert tone="error">{NOTE_ERRORS[pick("note_error")] ?? NOTE_ERRORS.save}</AdminAlert>}
        {pick("error") && (
          <AdminAlert tone="error">
            {pick("error") === "email" ? "Enter a valid email address." : pick("error") === "brands" ? "Select at least one valid brand." : pick("error") === "event" ? "Select a valid event." : pick("error") === "phone" ? "Phone number is too long (40 characters max)." : "Check the tester fields and try again."}
          </AdminAlert>
        )}
        {tab === "overview" ? (
          <div className="grid gap-5 xl:grid-cols-12">
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft xl:col-span-8">
              <h2 className="font-display text-xl font-800 uppercase text-navy">Contact details</h2>
              <form action={updateTester} className="mt-4 space-y-4">
                <input type="hidden" name="id" value={tester.id} />
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div><label className="admin-label" htmlFor="tp-name">Full name *</label><input id="tp-name" name="full_name" required defaultValue={tester.full_name} className="admin-input" /></div>
                  <div><label className="admin-label" htmlFor="tp-email">Email *</label><input id="tp-email" name="email" type="email" required defaultValue={tester.email} className="admin-input" /></div>
                  <div><label className="admin-label" htmlFor="tp-phone">Phone</label><input id="tp-phone" name="phone" type="tel" maxLength={40} defaultValue={tester.phone ?? ""} className="admin-input" /></div>
                  <div><label className="admin-label" htmlFor="tp-region">Region</label><select id="tp-region" name="region" defaultValue={tester.region ?? ""} className="admin-input"><option value="">Not specified</option>{regions.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}</select></div>
                  <div><label className="admin-label" htmlFor="tp-country">Country *</label><input id="tp-country" name="country" required defaultValue={tester.country} className="admin-input" /></div>
                  <div><label className="admin-label" htmlFor="tp-city">City *</label><input id="tp-city" name="city" required defaultValue={tester.city} className="admin-input" /></div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="admin-label" htmlFor="tp-event">Event</label>
                    <select id="tp-event" name="event_id" defaultValue={tester.event_id ?? ""} className="admin-input">
                      <option value="">Not specified</option>
                      {events.map((event) => <option key={event.id} value={event.id}>{event.title} - {event.city}, {event.country}</option>)}
                    </select>
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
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
                  <label className="flex cursor-pointer items-center gap-3 text-sm text-muted sm:col-span-2 lg:col-span-3">
                    <input type="checkbox" name="consent_marketing" value="yes" defaultChecked={tester.consent_marketing} className="h-4 w-4 accent-[#52b1e8]" />
                    Marketing consent given
                  </label>
                </div>
                <button type="submit" className="btn btn-primary btn-sm"><Save size={15} /> Save contact</button>
              </form>
            </section>
            <aside className="space-y-4 xl:col-span-4">
              <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                <h2 className="font-display text-lg font-800 uppercase text-navy">About this record</h2>
                <dl className="mt-3 space-y-2 text-xs">
                  <div><dt className="font-700 text-muted">Source</dt><dd className="text-navy">Tester form</dd></div>
                  <div><dt className="font-700 text-muted">Language</dt><dd className="text-navy">{tester.locale ?? "en"}</dd></div>
                  <div><dt className="font-700 text-muted">Marketing consent</dt><dd className="text-navy">{tester.consent_marketing ? "Yes" : "No"}</dd></div>
                  <div><dt className="font-700 text-muted">Created</dt><dd className="text-navy">{formatDateTime(tester.created_at)}</dd></div>
                </dl>
              </section>
            </aside>
          </div>
        ) : (
          <div className="grid gap-5 xl:grid-cols-12">
            <div className="space-y-5 xl:col-span-8">
              <section id="add-note" className="scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-soft">
                <h2 className="font-display text-xl font-800 uppercase text-navy">Quick note</h2>
                <form action={addContactNote} encType="multipart/form-data" className="mt-3">
                  <input type="hidden" name="source" value="tester" />
                  <input type="hidden" name="id" value={tester.id} />
                  <textarea name="body" rows={3} required maxLength={2000} placeholder="Write an internal note..." className="admin-input" />
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input name="attachments" type="file" multiple accept={NOTE_ATTACHMENT_ACCEPT} className="min-w-0 flex-1 text-xs text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3 file:py-1.5 file:font-display file:text-[0.68rem] file:font-700 file:uppercase file:tracking-[0.06em] file:text-white" />
                    <button type="submit" className="btn btn-primary btn-sm">Save note</button>
                  </div>
                </form>
              </section>
              <div className="flex flex-wrap items-center gap-2">
                {(["all", "emails", "notes", "system"] as const).map((filter) => (
                  <Link key={filter} href={`?tab=activity&filter=${filter}`} className={`rounded-lg px-3 py-1.5 font-display text-xs font-700 uppercase tracking-[0.06em] ${activityFilter === filter ? "bg-navy text-white" : "bg-white text-navy shadow-soft hover:bg-ice"}`}>
                    {filter === "all" ? "All" : filter === "emails" ? "Emails" : filter === "notes" ? "Notes" : "System"} ({counts[filter]})
                  </Link>
                ))}
              </div>
              <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                <h2 className="font-display text-xl font-800 uppercase text-navy">Timeline</h2>
                <div className="mt-4 space-y-2">
                  {timeline.length === 0 && <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">No activity in this filter yet.</p>}
                  {timeline.map((item, index) => (
                    <article key={`${item.kind}-${item.at}-${index}`} className="rounded-xl border border-line p-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <span className="flex min-w-0 items-start gap-2 text-sm font-700 leading-snug text-navy">
                          <span className="mt-0.5 shrink-0">
                            {item.kind === "emails" ? (item.direction === "inbound" ? <ArrowDownLeft size={15} className="text-emerald-600" /> : <ArrowUpRight size={15} className="text-brand-ink" />) : item.kind === "notes" ? <MessageCircle size={15} className="text-amber-600" /> : <UserRound size={15} className="text-brand-ink" />}
                          </span>
                          {item.kind === "emails" && item.emailId ? <Link href={`/admin/emails/${item.emailId}`} className="min-w-0 hover:text-brand-ink hover:underline">{item.title}</Link> : <span className="min-w-0">{item.title}</span>}
                        </span>
                        <span className="shrink-0 text-[0.65rem] text-muted">{formatDateTime(item.at)}</span>
                      </div>
                      {item.body && <p className="mt-1.5 line-clamp-2 whitespace-pre-wrap text-xs leading-relaxed text-muted">{item.body}</p>}
                      {item.kind === "notes" && item.attachments && item.attachments.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {item.attachments.map((attachment) => <a key={attachment.id} href={`/api/note-attachments/${attachment.id}`} className="inline-flex items-center gap-1 rounded-full bg-ice px-2.5 py-0.5 text-[0.68rem] font-600 text-navy"><Paperclip size={11} /> {attachment.filename}</a>)}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            </div>
            <aside className="space-y-4 xl:col-span-4">
              <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
                <h2 className="font-display text-lg font-800 uppercase text-navy">Contact snapshot</h2>
                <p className="mt-1 text-sm font-700 text-navy">{tester.full_name}</p>
                <p className="text-xs text-muted">{tester.email}</p>
                {tester.phone && <p className="text-xs text-muted">{tester.phone}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  {tester.email && <Link href={`/admin/emails/new?contact=tester:${tester.id}`} className="btn btn-primary btn-sm">Send email</Link>}
                  <Link href="?tab=activity#add-note" className="btn btn-secondary btn-sm">Add note</Link>
                </div>
              </section>
            </aside>
          </div>
        )}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_-12px_rgba(13,38,80,0.25)] backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-3 gap-2">
          {tester.email ? <Link href={`/admin/emails/new?contact=tester:${tester.id}`} className="btn btn-primary btn-sm w-full px-2">Reply</Link> : <span className="btn btn-secondary btn-sm pointer-events-none w-full px-2 opacity-40">Reply</span>}
          <Link href="?tab=activity#add-note" className="btn btn-secondary btn-sm w-full px-2">Note</Link>
          <details className="relative">
            <summary className="btn btn-secondary btn-sm w-full list-none px-2 [&::-webkit-details-marker]:hidden">More</summary>
            <div className="absolute bottom-full right-0 z-50 mb-2 w-52 rounded-xl border border-line bg-white p-2 shadow-card">
              {context.role === "admin" && (
                <form action={deleteTester}><input type="hidden" name="id" value={tester.id} /><ConfirmSubmitButton message={`Delete tester ${tester.full_name}? This cannot be undone.`} ariaLabel="Delete tester" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"><Trash2 size={14} /> Delete contact</ConfirmSubmitButton></form>
              )}
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
