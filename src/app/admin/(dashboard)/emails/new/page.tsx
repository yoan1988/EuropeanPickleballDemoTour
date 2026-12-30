import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import { getComposeContacts } from "@/lib/email-log";
import { sendNewContactEmail } from "@/actions/emails";
import ContactPicker from "@/components/admin/ContactPicker";
import AdminVideoUploader from "@/components/admin/AdminVideoUploader";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Compose email", robots: { index: false, follow: false } };

const ERROR_MESSAGES: Record<string, string> = {
  contact: "Select an accessible contact with a valid email address.",
  invalid: "Add a subject and message (max 5000 characters).",
  send: "The email could not be sent. Please check Resend configuration and try again.",
  attachment: "An attachment is invalid, too large, or exceeds the 15 MB total limit.",
};

export default async function AdminComposeEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ contact?: string; error?: string }>;
}) {
  const context = await requireStaffContext();
  const query = await searchParams;
  const contacts = await getComposeContacts(context);
  const selected = query.contact && contacts.some((item) => item.value === query.contact) ? query.contact : "";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/admin/emails" className="inline-flex items-center gap-1.5 text-sm font-600 text-muted hover:text-brand-ink">
          <ArrowLeft size={16} /> Back to emails
        </Link>
        <p className="mt-4 font-display text-sm font-700 uppercase tracking-[0.18em] text-brand-ink">Mailbox</p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Compose email</h1>
        <p className="mt-2 text-sm text-muted">
          Send an email from <strong className="text-navy">hello@pickleballdemotour.com</strong>. It is logged in Emails and attached to the selected contact.
        </p>
      </div>

      {query.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {ERROR_MESSAGES[query.error] ?? "Something went wrong. Please try again."}
        </p>
      )}

      {context.role === "admin" && (
        <AdminVideoUploader compact />
      )}

      {contacts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center">
          <h2 className="font-display text-xl font-800 uppercase text-navy">No contacts available</h2>
          <p className="mt-2 text-sm text-muted">Add a contact with an email address first, or check your assigned staff scope.</p>
        </div>
      ) : (
        <form action={sendNewContactEmail} encType="multipart/form-data" className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <div>
            <label className="admin-label" htmlFor="compose-contact-search">To contact *</label>
            <ContactPicker
              name="contact"
              inputId="compose-contact-search"
              options={contacts.map((contact) => ({ value: contact.value, label: contact.label }))}
              defaultValue={selected}
              placeholder="Search by name, email or organization..."
              required
            />
            {context.role === "staff" && (
              <p className="mt-2 text-xs text-muted">Only contacts in your assigned scope are available.</p>
            )}
          </div>
          <div>
            <label className="admin-label" htmlFor="compose-subject">Subject *</label>
            <input id="compose-subject" name="subject" required maxLength={250} className="admin-input" placeholder="Email subject" />
          </div>
          <div>
            <label className="admin-label" htmlFor="compose-body">Message *</label>
            <textarea id="compose-body" name="body" rows={9} required maxLength={5000} className="admin-input" placeholder="Write your email..." />
          </div>
          <div>
            <label className="admin-label" htmlFor="compose-attachments">Attachments (optional)</label>
            <input id="compose-attachments" name="attachments" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx,.zip" className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-navy file:px-3.5 file:py-2 file:font-display file:text-xs file:font-700 file:uppercase file:tracking-[0.06em] file:text-white hover:file:bg-navy" />
            <p className="mt-1 text-xs text-muted">Up to 5 files, max 15 MB total. PDF, images, Office files, CSV, TXT or ZIP.</p>
          </div>
          <button type="submit" className="btn btn-primary btn-sm">Send email</button>
        </form>
      )}
    </div>
  );
}
