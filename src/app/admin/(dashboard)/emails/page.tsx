import type { Metadata } from "next";
import AdminTabs from "@/components/admin/AdminTabs";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Mail, SlidersHorizontal, Trash2 } from "lucide-react";
import CollapsibleCard from "@/components/ui/CollapsibleCard";
import { requireStaffContext } from "@/lib/auth";
import AdminFilters, { type AdminFilterField } from "@/components/admin/AdminFilters";
import {
  getEmailContactDetails,
  getEmailInbox,
  type EmailInboxFilters,
  type EmailContactDetails,
} from "@/lib/email-log";
import { formatDateTime } from "@/lib/format";
import { getStaffList } from "@/lib/admin-crm";
import { deleteEmailMessage } from "@/actions/emails";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { isEmailActionNeeded } from "@/lib/action-highlight";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Mailbox", robots: { index: false, follow: false } };

function pickParam(params: Record<string, string | string[] | undefined>, key: string): string {
  const value = params[key];
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function AdminEmailsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await requireStaffContext();
  const params = await searchParams;
  const pick = (key: string) => pickParam(params, key);

  const direction = ["inbound", "outbound"].includes(pick("direction"))
    ? (pick("direction") as "inbound" | "outbound")
    : "all";
  const status = ["failed", "sent", "received"].includes(pick("status"))
    ? (pick("status") as "failed" | "sent" | "received")
    : "all";
  const handled = ["unhandled", "handled"].includes(pick("handled"))
    ? (pick("handled") as "unhandled" | "handled")
    : "all";
  const allowedContacts =
    context.role === "admin"
      ? ["enquiry", "tester", "brand", "no_contact"]
      : ["enquiry", "tester"];
  const contact = allowedContacts.includes(pick("contact"))
    ? (pick("contact") as EmailInboxFilters["contact"])
    : "all";
  const rawVisibility = pick("visibility");
  const visibility =
    context.role === "admin" &&
    (rawVisibility === "admin_only" || /^[0-9a-f-]{36}$/i.test(rawVisibility))
      ? rawVisibility
      : "all";
  const period = ["today", "7d", "30d", "month"].includes(pick("period")) ? pick("period") : "all";
  let from = "";
  let to = "";
  const now = new Date();
  if (period !== "all") {
    const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (period === "7d") startDate.setUTCDate(startDate.getUTCDate() - 6);
    if (period === "30d") startDate.setUTCDate(startDate.getUTCDate() - 29);
    if (period === "month") startDate.setUTCDate(1);
    from = startDate.toISOString();
    to = now.toISOString();
  }
  const page = Math.max(1, Number(pick("page")) || 1);
  const filters: EmailInboxFilters = {
    direction,
    status,
    handled,
    contact,
    visibility,
    q: pick("q"),
    from,
    to,
    page,
  };
  const [result, staffList] = await Promise.all([
    getEmailInbox(context, filters),
    context.role === "admin" ? getStaffList() : Promise.resolve([]),
  ]);
  const staffEmails = new Map(staffList.map((member) => [member.id, member.email]));
  const detailsByContact = new Map<string, EmailContactDetails | null>();
  await Promise.all(
    Array.from(
      new Set(
        result.rows
          .filter((row) => row.contact_source && row.contact_id)
          .map((row) => `${row.contact_source}:${row.contact_id}`),
      ),
    ).map(async (key) => {
      const [source, id] = key.split(":");
      const details = await getEmailContactDetails({
        source: source as "enquiry" | "tester" | "brand",
        id,
      });
      detailsByContact.set(key, details);
    }),
  );

  const activeFilterCount = [
    Boolean(filters.q),
    direction !== "all",
    status !== "all",
    handled !== "all",
    contact !== "all",
    context.role === "admin" && visibility !== "all",
    period !== "all",
  ].filter(Boolean).length;
  const filterFields: AdminFilterField[] = [
    {
      name: "q",
      label: "Search",
      type: "search",
      value: pick("q"),
      placeholder: "Subject, sender, message text...",
      wide: true,
    },
    {
      name: "direction",
      label: "Direction",
      type: "select",
      value: direction,
      options: [
        { value: "all", label: "All messages" },
        { value: "inbound", label: "Received (inbox)" },
        { value: "outbound", label: "Sent" },
      ],
    },
    {
      name: "status",
      label: "Delivery status",
      type: "select",
      value: status,
      options: [
        { value: "all", label: "All statuses" },
        { value: "failed", label: "Failed" },
        { value: "sent", label: "Sent" },
        { value: "received", label: "Received" },
      ],
    },
    {
      name: "handled",
      label: "Handling",
      type: "select",
      value: handled,
      options: [
        { value: "all", label: "All handling states" },
        { value: "unhandled", label: "Needs handling" },
        { value: "handled", label: "Handled" },
      ],
    },
    {
      name: "contact",
      label: "Contact",
      type: "select",
      value: contact ?? "all",
      options: [
        { value: "all", label: "All contacts" },
        { value: "enquiry", label: "Enquiry contacts" },
        { value: "tester", label: "Tester contacts" },
        ...(context.role === "admin"
          ? [
              { value: "brand", label: "Brand contacts" },
              { value: "no_contact", label: "No contact linked" },
            ]
          : []),
      ],
    },
    ...(context.role === "admin"
      ? [{
          name: "visibility",
          label: "Email assignment",
          type: "select" as const,
          value: visibility,
          options: [
            { value: "all", label: "All assignments" },
            { value: "admin_only", label: "Admin only" },
            ...staffList.map((member) => ({
              value: member.id,
              label: `${member.email}${member.active ? "" : " (inactive)"}`,
            })),
          ],
        }]
      : []),
    {
      name: "period",
      label: "Date",
      type: "select",
      value: period,
      options: [
        { value: "all", label: "All time" },
        { value: "today", label: "Today" },
        { value: "7d", label: "Last 7 days" },
        { value: "30d", label: "Last 30 days" },
        { value: "month", label: "This month" },
      ],
    },
  ];

  const pageHref = (target: number) => {
    const next = new URLSearchParams();
    if (filters.q) next.set("q", filters.q);
    if (direction !== "all") next.set("direction", direction);
    if (status !== "all") next.set("status", status);
    if (handled !== "all") next.set("handled", handled);
    if (contact && contact !== "all") next.set("contact", contact);
    if (context.role === "admin" && visibility !== "all") next.set("visibility", visibility);
    if (period !== "all") next.set("period", period);
    if (target > 1) next.set("page", String(target));
    const query = next.toString();
    return `/admin/emails${query ? `?${query}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand-ink">Mailbox</p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Mailbox</h1>
          <p className="mt-2 text-sm text-muted">
            Messages sent and received from <strong className="text-navy">hello@pickleballdemotour.com</strong>, linked to their contact record.
          </p>
        </div>
        <Link href="/admin/emails/new" className="btn btn-primary btn-sm">Compose email</Link>
      </div>

      <AdminTabs
        ariaLabel="Mailbox workspace"
        tabs={[
          { href: "/admin/emails", label: "Mailbox", active: true },
          { href: "/admin/videos", label: "Video links" },
        ]}
      />

      {params.sent && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Email sent from hello@pickleballdemotour.com and attached to the contact.</p>}
      {params.deleted && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Email deleted from the admin inbox.</p>}

      <CollapsibleCard
        title="Filters"
        description="Search mailbox by sender, contact, direction, status, handling and date."
        icon={SlidersHorizontal}
        defaultOpen={activeFilterCount > 0}
        openLabel="Show filters"
        closeLabel="Hide filters"
        badge={
          activeFilterCount > 0 ? (
            <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white group-open:bg-white/20">
              {activeFilterCount}
            </span>
          ) : undefined
        }
      >
        <AdminFilters fields={filterFields} />
        <p className="mt-3 text-xs text-muted">{result.total} message(s)</p>
      </CollapsibleCard>

      {result.rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand-ink"><Mail size={22} /></span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">No emails found</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">Sent confirmations and replies appear here automatically. Received emails appear once Resend inbound delivery is forwarded to this site.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {result.rows.map((message) => {
            const contactKey = message.contact_source && message.contact_id ? `${message.contact_source}:${message.contact_id}` : "";
            const contactDetails = contactKey ? detailsByContact.get(contactKey) : null;
            const isInbound = message.direction === "inbound";
            return (
              <article key={message.id} className={`rounded-2xl border border-line bg-white p-5 shadow-soft ${isEmailActionNeeded(message, context.role, context.staff?.id) ? "needs-action" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.08em] ${isInbound ? "bg-emerald-100 text-emerald-700" : "bg-brand/10 text-brand-ink"}`}>
                        {isInbound ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
                        {isInbound ? "Received" : "Sent"}
                      </span>
                      <span className="text-xs text-muted">{formatDateTime(message.created_at)}</span>
                      {message.status !== "sent" && message.status !== "received" && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[0.65rem] font-700 uppercase text-red-700">{message.status}</span>
                      )}
                      {isInbound && (
                        <span className={`rounded-full px-2 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.06em] ${message.assigned_staff_id ? "bg-amber-100 text-amber-800" : "bg-ice text-muted"}`}>
                          {message.assigned_staff_id
                            ? context.role === "admin"
                              ? `Assigned: ${staffEmails.get(message.assigned_staff_id) ?? "Staff"}`
                              : "Assigned to you"
                            : "Admin only"}
                        </span>
                      )}
                      {isInbound && message.handled_at && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.06em] text-emerald-700">Handled</span>
                      )}
                      {isInbound && message.assigned_staff_id && !message.handled_at && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[0.65rem] font-700 uppercase tracking-[0.06em] text-red-700">Needs handling</span>
                      )}
                    </div>
                    <h2 className="mt-2 font-display text-xl font-800 uppercase leading-tight text-navy">
                      <Link href={`/admin/emails/${message.id}`} className="hover:text-brand-ink">{message.subject || "(No subject)"}</Link>
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      {isInbound ? <>From <strong className="text-navy">{message.from_name ? `${message.from_name} <${message.from_email}>` : message.from_email}</strong></> : <>To <strong className="text-navy">{message.to_emails.join(", ")}</strong></>}
                      {isInbound && message.to_emails.length > 0 && <> · To {message.to_emails.join(", ")}</>}
                    </p>
                    {(message.body_text || message.body_html) ? (
                      <p className="mt-2 line-clamp-2 text-sm text-muted">
                        {(message.body_text ?? message.body_html?.replace(/<[^>]+>/g, " ") ?? "").replace(/\s+/g, " ").trim().slice(0, 180)}
                      </p>
                    ) : (
                      <p className="mt-2 text-xs text-muted">{message.error || "Message body unavailable."}</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Link href={`/admin/emails/${message.id}`} className="btn btn-secondary btn-sm">Open message</Link>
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
                    {contactDetails ? (
                      <Link href={contactDetails.href} className="text-xs font-600 text-brand-ink hover:underline">
                        {contactDetails.label}: {contactDetails.name}
                      </Link>
                    ) : contactKey ? (
                      <span className="text-xs text-muted">Linked contact unavailable</span>
                    ) : (
                      <span className="rounded-full bg-ice px-2 py-0.5 text-[0.65rem] font-600 text-muted" title="This email is not linked to any contact yet.">No contact linked</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          {result.pages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-2 text-sm">
              {result.page > 1 ? <Link href={pageHref(result.page - 1)} className="btn btn-secondary btn-sm">Previous</Link> : <span />}
              <span className="text-xs text-muted">Page {result.page} of {result.pages}</span>
              {result.page < result.pages ? <Link href={pageHref(result.page + 1)} className="btn btn-secondary btn-sm">Next</Link> : <span />}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
