import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, ExternalLink, Trash2 } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import {
  getComposeContacts,
  getEmailContactDetails,
  getScopedEmailMessage,
} from "@/lib/email-log";
import {
  getScopedEnquiry,
  getScopedTester,
  getStaffCountryOptions,
  getStaffList,
} from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import {
  assignIncomingEmail,
  attachEmailToContact,
  createContactFromEmail,
  deleteEmailMessage,
  replyToEmail,
} from "@/actions/emails";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import ContactPicker from "@/components/admin/ContactPicker";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Email", robots: { index: false, follow: false } };

const ERROR_MESSAGES: Record<string, string> = {
  contact: "This email has no accessible recipient contact for this action.",
  invalid: "Write a message and a subject (max 5000 characters).",
  send: "The email could not be sent. Please check Resend configuration and try again.",
  assign: "Could not update the email assignment. Please try again.",
  has_contact: "This email already has an attached contact.",
  attach: "Could not attach the contact to this email. Please try again.",
  contact_invalid: "Check the contact fields: type, name, valid email, region and country are required.",
  contact_scope: "This region/country is outside your assigned staff scope.",
  contact_save: "Could not create the contact. Please try again.",
};

export default async function AdminEmailDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sent?: string; assigned?: string; attached?: string; error?: string }>;
}) {
  const context = await requireStaffContext();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const message = await getScopedEmailMessage(context, id);
  if (!message) notFound();
  const [contact, staffList] = await Promise.all([
    message.contact_source && message.contact_id
      ? getEmailContactDetails({ source: message.contact_source, id: message.contact_id })
      : Promise.resolve(null),
    context.role === "admin" ? getStaffList() : Promise.resolve([]),
  ]);
  const attachableContacts = contact ? [] : await getComposeContacts(context);
  const allRegions = contact ? [] : await getRegions();
  const countryOptions = contact ? [] : await getStaffCountryOptions();
  const allowedRegions =
    context.role === "staff"
      ? allRegions.filter((region) => (context.staff?.regions ?? []).includes(region.code))
      : allRegions;
  const datalistCountries =
    context.role === "staff" && (context.staff?.countries?.length ?? 0) > 0
      ? context.staff?.countries ?? []
      : countryOptions;
  const suggestedContactName =
    message.from_name || message.from_email.split("@")[0] || "Contact";

  let contactAccessible = false;
  if (contact) {
    if (context.role === "admin") contactAccessible = true;
    else if (contact.source === "tester") contactAccessible = Boolean(await getScopedTester(context, contact.id));
    else if (contact.source === "enquiry") contactAccessible = Boolean(await getScopedEnquiry(context, contact.id));
  }

  const isInbound = message.direction === "inbound";
  const replyTo = isInbound ? message.from_email : contact?.email ?? "";
  const canReply = Boolean(replyTo);
  const replySubject = /^re:/i.test(message.subject) ? message.subject : `Re: ${message.subject || "Your message"}`;
  const staffEmails = new Map(staffList.map((member) => [member.id, member.email]));
  const assignedStaffEmail = message.assigned_staff_id ? staffEmails.get(message.assigned_staff_id) ?? "Staff" : null;
  const staffOptions = staffList.filter((member) => member.active || member.id === message.assigned_staff_id);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/emails" className="inline-flex items-center gap-1.5 text-sm font-600 text-muted hover:text-brand">
          <ArrowLeft size={16} /> Back to emails
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">Email message</p>
            <h1 className="mt-1 break-words font-display text-3xl font-800 uppercase leading-tight text-navy sm:text-4xl">
              {message.subject || "(No subject)"}
            </h1>
            <p className="mt-2 text-xs text-muted">
              {isInbound ? "Received" : "Sent"} · {formatDateTime(message.created_at)}
              {message.created_by_email ? ` · by ${message.created_by_email}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-700 uppercase tracking-[0.08em] ${isInbound ? "bg-emerald-100 text-emerald-700" : "bg-brand/10 text-brand"}`}>
              {isInbound ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
              {isInbound ? "Received" : "Sent"}
            </span>
            {context.role === "admin" && (
              <form action={deleteEmailMessage}>
                <input type="hidden" name="id" value={message.id} />
                <ConfirmSubmitButton
                  message={`Delete "${message.subject || "(No subject)"}" from the admin inbox? This only removes it from the dashboard.`}
                  ariaLabel="Delete email"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-600 text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={14} /> Delete
                </ConfirmSubmitButton>
              </form>
            )}
          </div>
        </div>
      </div>

      {query.sent && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Reply sent from hello@pickleballdemotour.com and attached to the contact.</p>}
      {query.assigned && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Email visibility saved.</p>}
      {query.attached && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Email attached to the contact.</p>}
      {query.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {ERROR_MESSAGES[query.error] ?? "Something went wrong. Please try again."}
        </p>
      )}

      {isInbound && (
        <div className="rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy shadow-soft">
          {context.role === "staff" ? (
            <>This incoming email is assigned to you. Only admin and you can see it.</>
          ) : assignedStaffEmail ? (
            <>Visible to admin and <strong>{assignedStaffEmail}</strong> only.</>
          ) : (
            <>Visible to admin only. Assign it to one staff member below to share it with them.</>
          )}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">From</dt>
                <dd className="mt-1 break-all text-navy">{message.from_name ? `${message.from_name} <${message.from_email}>` : message.from_email}</dd>
              </div>
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">To</dt>
                <dd className="mt-1 break-all text-navy">{message.to_emails.join(", ") || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Status</dt>
                <dd className="mt-1 capitalize text-navy">{message.status}</dd>
              </div>
              <div>
                <dt className="text-xs font-700 uppercase tracking-[0.1em] text-muted">Message ID</dt>
                <dd className="mt-1 break-all font-mono text-xs text-navy">{message.resend_email_id ?? message.message_id ?? "—"}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Message</h2>
            {message.body_text ? (
              <pre className="mt-4 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-navy">{message.body_text}</pre>
            ) : message.body_html ? (
              <iframe
                title="Email content"
                sandbox=""
                srcDoc={message.body_html}
                className="mt-4 h-[480px] w-full rounded-xl border border-line bg-white"
              />
            ) : (
              <p className="mt-4 rounded-xl bg-ice px-4 py-3 text-sm text-muted">
                {message.error || "No message body is available for this email."}
              </p>
            )}
            {message.error && (message.body_text || message.body_html) && (
              <p className="mt-3 text-xs text-amber-700">{message.error}</p>
            )}
          </section>

          {canReply && (
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
              <h2 className="font-display text-xl font-800 uppercase text-navy">Reply</h2>
              <p className="mt-1 text-xs text-muted">
                Sent from <strong className="text-navy">hello@pickleballdemotour.com</strong> to {replyTo}.
                {contact ? " Attached to this contact." : " No contact is linked; the sent reply will be saved without a contact."}
              </p>
              <form action={replyToEmail} className="mt-4 space-y-4">
                <input type="hidden" name="id" value={message.id} />
                <div>
                  <label className="admin-label" htmlFor="reply-subject">Subject</label>
                  <input id="reply-subject" name="subject" defaultValue={replySubject} required maxLength={250} className="admin-input" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="reply-body">Message</label>
                  <textarea id="reply-body" name="body" rows={6} required maxLength={5000} className="admin-input" placeholder="Write your reply..." />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">Send reply</button>
              </form>
            </section>
          )}
        </div>

        <div className="space-y-6 xl:col-span-4">
          {isInbound && context.role === "admin" && (
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <h2 className="font-display text-xl font-800 uppercase text-navy">Assignment</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Incoming emails start with admin only. Assign to one staff member; only admin and that staff member will see this email and its replies.
              </p>
              <p className="mt-3 text-sm font-600 text-navy">
                Current: {assignedStaffEmail ? `Admin + ${assignedStaffEmail}` : "Admin only"}
              </p>
              <form action={assignIncomingEmail} className="mt-3 space-y-3">
                <input type="hidden" name="id" value={message.id} />
                <div>
                  <label className="admin-label" htmlFor="assign-staff">Visible to admin +</label>
                  <select id="assign-staff" name="staff_id" defaultValue={message.assigned_staff_id ?? ""} className="admin-input">
                    <option value="">Admin only</option>
                    {staffOptions.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.email}{member.active ? "" : " (inactive)"}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="btn btn-primary btn-sm">Save assignment</button>
              </form>
              {staffOptions.filter((member) => member.active).length === 0 && (
                <p className="mt-2 text-xs text-muted">No active staff accounts yet. Create one under Staff first.</p>
              )}
            </section>
          )}

          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Attached contact</h2>
            {contact ? (
              <div className="mt-4 space-y-2 text-sm">
                <p className="inline-block rounded-full bg-ice px-2.5 py-1 text-[0.65rem] font-700 uppercase tracking-[0.08em] text-brand">{contact.label}</p>
                <p className="font-700 text-navy">{contact.name}</p>
                <p className="break-all text-xs text-muted">{contact.email || "No email on record"}</p>
                {contactAccessible ? (
                  <Link href={contact.href} className="btn btn-secondary btn-sm mt-2 inline-flex">
                    <ExternalLink size={14} /> Open contact record
                  </Link>
                ) : (
                  <p className="text-xs text-muted">Contact record is not available in your assigned scope; the email itself remains available to you.</p>
                )}
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <p className="text-sm text-muted">
                  {message.contact_id
                    ? "The attached contact record is not available."
                    : "No contact is linked to this email yet. Attach it to an existing contact or create a new one."}
                </p>
                {!message.contact_id && (
                  <>
                    <details className="rounded-xl border border-line p-3">
                      <summary className="cursor-pointer text-sm font-700 text-navy">Attach to existing contact</summary>
                      {attachableContacts.length === 0 ? (
                        <p className="mt-3 text-xs text-muted">No contacts are available in your scope.</p>
                      ) : (
                        <form action={attachEmailToContact} className="mt-3 space-y-3">
                          <input type="hidden" name="email_id" value={message.id} />
                          <div>
                            <label className="admin-label" htmlFor="attach-contact-search">Existing contact *</label>
                            <ContactPicker
                              name="contact"
                              inputId="attach-contact-search"
                              options={attachableContacts.map((item) => ({ value: item.value, label: item.label }))}
                              placeholder="Search by name, email or organization..."
                              required
                            />
                          </div>
                          <button type="submit" className="btn btn-primary btn-sm">Attach contact</button>
                        </form>
                      )}
                    </details>
                    <details className="rounded-xl border border-line p-3">
                      <summary className="cursor-pointer text-sm font-700 text-navy">Create new contact</summary>
                      <form action={createContactFromEmail} className="mt-3 space-y-3">
                        <input type="hidden" name="email_id" value={message.id} />
                        <div>
                          <label className="admin-label" htmlFor="ec-type">Type *</label>
                          <select id="ec-type" name="type" defaultValue="other" className="admin-input">
                            <option value="brand">Brand</option>
                            <option value="club">Club & organizer</option>
                            <option value="player">Player</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                        <div>
                          <label className="admin-label" htmlFor="ec-name">Contact name *</label>
                          <input id="ec-name" name="contact_name" required defaultValue={suggestedContactName} className="admin-input" />
                        </div>
                        <div>
                          <label className="admin-label" htmlFor="ec-email">Email *</label>
                          <input id="ec-email" name="email" type="email" required defaultValue={message.from_email} className="admin-input" />
                        </div>
                        <div>
                          <label className="admin-label" htmlFor="ec-org">Organization</label>
                          <input id="ec-org" name="organization" className="admin-input" />
                        </div>
                        <div>
                          <label className="admin-label" htmlFor="ec-role">Role / position (optional)</label>
                          <input id="ec-role" name="role_title" maxLength={160} className="admin-input" placeholder="e.g. Marketing manager, Club president" />
                        </div>
                        <div>
                          <label className="admin-label" htmlFor="ec-region">Region *</label>
                          <select id="ec-region" name="region" required defaultValue="" className="admin-input">
                            <option value="">Select region</option>
                            {allowedRegions.map((region) => (
                              <option key={region.code} value={region.code}>{region.name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="admin-label" htmlFor="ec-country">Country *</label>
                          <input id="ec-country" name="country" required list="ec-countries" className="admin-input" />
                          <datalist id="ec-countries">
                            {datalistCountries.map((country) => <option key={country} value={country} />)}
                          </datalist>
                          {context.role === "staff" && (context.staff?.countries?.length ?? 0) > 0 && (
                            <p className="mt-1 text-xs text-muted">Allowed countries: {(context.staff?.countries ?? []).join(", ")}</p>
                          )}
                        </div>
                        <div>
                          <label className="admin-label" htmlFor="ec-city">City</label>
                          <input id="ec-city" name="city" className="admin-input" />
                        </div>
                        <p className="text-xs leading-relaxed text-muted">
                          {context.role === "staff"
                            ? "This contact will be assigned to you and admin automatically."
                            : assignedStaffEmail
                              ? `This contact will be assigned to admin + ${assignedStaffEmail}.`
                              : "This contact will be visible to admin only. You can assign it to a staff member later."}
                        </p>
                        <button type="submit" className="btn btn-primary btn-sm">Create contact &amp; attach</button>
                      </form>
                    </details>
                  </>
                )}
              </div>
            )}
          </section>
          <section className="rounded-2xl border border-line bg-white p-5 text-xs text-muted shadow-soft">
            <h2 className="font-display text-lg font-800 uppercase text-navy">How this works</h2>
            <p className="mt-2 leading-relaxed">Every email sent from the dashboard uses hello@pickleballdemotour.com and is logged here. Incoming emails start assigned to admin only; admin can share an incoming email with one staff member, and only admin and that staff member can see it.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
