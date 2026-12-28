import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Mail } from "lucide-react";
import type { EmailMessage } from "@/lib/types";
import { formatDateTime } from "@/lib/format";

export default function ContactEmails({
  messages,
  composeHref,
}: {
  messages: EmailMessage[];
  composeHref?: string;
}) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Emails</h2>
        <div className="flex flex-wrap items-center gap-3">
          {composeHref && (
            <Link href={composeHref} className="btn btn-secondary btn-sm">Send email</Link>
          )}
          <Link href="/admin/emails" className="text-xs font-600 text-brand-ink hover:underline">
            Open email inbox
          </Link>
        </div>
      </div>
      <p className="mt-1 text-xs text-muted">Messages received and sent from hello@pickleballdemotour.com for this contact.</p>
      {messages.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No emails for this contact yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {messages.map((message) => (
            <li key={message.id}>
              <Link href={`/admin/emails/${message.id}`} className="flex items-start gap-3 py-3 hover:text-brand-ink">
                <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${message.direction === "inbound" ? "bg-emerald-100 text-emerald-700" : "bg-brand/10 text-brand-ink"}`}>
                  {message.direction === "inbound" ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-600 text-navy">{message.subject || "(No subject)"}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted">
                    {message.direction === "inbound" ? "Received" : "Sent"} · {message.direction === "inbound" ? message.from_email : message.to_emails.join(", ")} · {formatDateTime(message.created_at)}
                  </span>
                </span>
                <Mail size={14} className="mt-1 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
