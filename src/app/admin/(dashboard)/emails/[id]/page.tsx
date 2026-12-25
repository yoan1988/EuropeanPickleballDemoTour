import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, ExternalLink } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import { getEmailContactDetails, getScopedEmailMessage } from "@/lib/email-log";
import { replyToEmail } from "@/actions/emails";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Email", robots: { index: false, follow: false } };

const ERROR_MESSAGES: Record<string, string> = {
  contact: "This email is not attached to an accessible contact, so a reply cannot be sent.",
  invalid: "Write a message and a subject (max 5000 characters).",
  send: "The email could not be sent. Please check Resend configuration and try again.",
};

export default async function AdminEmailDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const context = await requireStaffContext();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const message = await getScopedEmailMessage(context, id);
  if (!message) notFound();
  const contact =
    message.contact_source && message.contact_id
      ? await getEmailContactDetails({ source: message.contact_source, id: message.contact_id })
      : null;
  const isInbound = message.direction === "inbound";
  const replySubject = /^re:/i.test(message.subject) ? message.subject : `Re: ${message.subject || "Your message"}`;
  const canReply = Boolean(contact?.email);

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
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-700 uppercase tracking-[0.08em] ${isInbound ? "bg-emerald-100 text-emerald-700" : "bg-brand/10 text-brand"}`}>
            {isInbound ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
            {isInbound ? "Received" : "Sent"}
          </span>
        </div>
      </div>

      {query.sent && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Reply sent from hello@pickleballdemotour.com and attached to the contact.</p>}
      {query.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {ERROR_MESSAGES[query.error] ?? "Something went wrong. Please try again."}
        </p>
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

          {canReply && contact && (
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
              <h2 className="font-display text-xl font-800 uppercase text-navy">Reply</h2>
              <p className="mt-1 text-xs text-muted">
                Sent from <strong className="text-navy">hello@pickleballdemotour.com</strong> to {contact.email} and attached to this contact.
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
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Attached contact</h2>
            {contact ? (
              <div className="mt-4 space-y-2 text-sm">
                <p className="rounded-full bg-ice px-2.5 py-1 text-[0.65rem] font-700 uppercase tracking-[0.08em] text-brand inline-block">{contact.label}</p>
                <p className="font-700 text-navy">{contact.name}</p>
                <p className="break-all text-xs text-muted">{contact.email || "No email on record"}</p>
                <Link href={contact.href} className="btn btn-secondary btn-sm mt-2 inline-flex">
                  <ExternalLink size={14} /> Open contact record
                </Link>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">
                {message.contact_id ? "The attached contact record is not available or outside your assigned scope." : "No contact matched this email address. It will attach automatically when a matching contact exists."}
              </p>
            )}
          </section>
          <section className="rounded-2xl border border-line bg-white p-5 text-xs text-muted shadow-soft">
            <h2 className="font-display text-lg font-800 uppercase text-navy">How this works</h2>
            <p className="mt-2 leading-relaxed">Every automated and manual email sent from the dashboard uses hello@pickleballdemotour.com and is logged here. Incoming replies received by Resend are matched by sender email to the contact.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
