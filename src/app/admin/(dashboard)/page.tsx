import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Inbox,
  ListTodo,
  Plus,
  Receipt,
  Tags,
  Users,
} from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import StaffOverview from "@/components/admin/StaffOverview";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminStatCard from "@/components/admin/AdminStatCard";
import {
  getAdminBrands,
  getAdminEnquiries,
  getAdminEvents,
  getSettings,
  ENQUIRY_TYPE_LABELS,
} from "@/lib/data";
import { formatDateTime, formatEventDate } from "@/lib/format";
import { getAdminAlertCounts } from "@/lib/alerts";
import { getPublicNetworkData, NETWORK_PUBLISH_THRESHOLD } from "@/lib/network";
import { getShippingLocations } from "@/lib/shipping";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin overview",
  robots: { index: false, follow: false },
};

export default async function AdminOverviewPage() {
  const context = await requireStaffContext();
  if (context.role === "staff") {
    if (context.staff) return <StaffOverview staff={context.staff} />;
    return null;
  }
  const [events, brands, enquiries, settings, network, locations] = await Promise.all([
    getAdminEvents(),
    getAdminBrands(),
    getAdminEnquiries(),
    getSettings(),
    getPublicNetworkData("en"),
    getShippingLocations(true),
  ]);

  const alerts = await getAdminAlertCounts();
  const attentionGroups = [
    {
      label: "Inbox",
      items: [
        { label: "New enquiries", value: alerts.newEnquiries, href: "/admin/enquiries?status=new" },
        { label: "Inbound emails awaiting owner", value: alerts.inboxAwaitingOwner, href: "/admin/emails?direction=inbound&visibility=admin_only&handled=unhandled" },
        { label: "Overdue follow-ups", value: alerts.overdueFollowups, href: "/admin/pipeline?next_action=overdue", tone: "red" },
        { label: "Due today", value: alerts.dueToday, href: "/admin/pipeline?next_action=today" },
        { label: "Unread internal notes", value: alerts.unreadNotes, href: "/admin/pipeline?type=note&unread=1" },
        { label: "Failed outbound emails", value: alerts.failedEmails, href: "/admin/emails?status=failed", tone: "red" },
      ],
    },
    {
      label: "Events",
      items: [
        { label: "Event proposals to review", value: alerts.eventProposals, href: "/admin/event-proposals" },
        { label: "Events needing setup", value: alerts.eventSetupMissing, href: "/admin/events?needs_setup=1" },
        { label: "New job applications", value: alerts.newJobApplications, href: "/admin/hiring?tab=applications&status=new" },
      ],
    },
    {
      label: "Finance",
      items: [
        { label: "Documents to send", value: alerts.documentsToSend, href: "/admin/invoices?status=requested" },
        { label: "Sent invoices awaiting payment", value: alerts.unpaidInvoices, href: "/admin/invoices?status=sent" },
        { label: "Refunds to process", value: alerts.pendingRefunds, href: "/admin/invoices?tab=refunds" },
        { label: "Expenses to review", value: alerts.expensesToReview, href: "/admin/accounting?tab=expenses&status=pending_review" },
        { label: "Staff payment requests", value: alerts.staffPaymentRequests, href: "/admin/accounting?tab=payments#staff-payment-requests" },
        { label: "Settlements to finalize", value: alerts.readySettlements, href: "/admin/accounting?tab=settlements" },
      ],
    },
    {
      label: "Partners",
      items: [
        { label: "Brand approvals waiting", value: alerts.approvals, href: "/admin/approvals" },
      ],
    },
  ].map((group) => ({
    ...group,
    items: group.items.filter((item) => item.value > 0),
  })).filter((group) => group.items.length > 0);
  const attentionCount = attentionGroups.reduce(
    (total, group) => total + group.items.length,
    0,
  );

  const upcomingEvents = events
    .filter((event) => event.status === "upcoming")
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  const upcomingCount = upcomingEvents.length;
  const nextEvent = upcomingEvents[0];
  const visibleBrands = brands.filter((brand) => brand.visible).length;
  const newEnquiries = alerts.newEnquiries;
  const hasEmailKey = Boolean(process.env.RESEND_API_KEY);
  const notificationRecipient = settings.notificationEmail || settings.contactEmail;
  const invoiceActionCount =
    alerts.documentsToSend + alerts.unpaidInvoices + alerts.pendingRefunds;

  const setupItems = [
    {
      label: "Invoicing details complete",
      done: alerts.invoicingSetupMissing === 0,
      href: "/admin/settings?tab=invoicing",
    },
    {
      label: "At least one active shipping hub",
      done: locations.length > 0,
      href: "/admin/team?tab=hubs",
    },
    {
      label: "At least one upcoming event",
      done: upcomingCount > 0,
      href: "/admin/events/new",
    },
    {
      label: "At least one brand visible on the site",
      done: visibleBrands > 0,
      href: "/admin/brands",
    },
    {
      label: NETWORK_PUBLISH_THRESHOLD === 1 ? "First public network profile published" : `${NETWORK_PUBLISH_THRESHOLD} public network profiles published`,
      done: network.activeCount >= NETWORK_PUBLISH_THRESHOLD,
      href: "/admin/team",
    },
  ];
  const setupDone = setupItems.filter((item) => item.done).length;

  const stats = [
    {
      label: "New enquiries",
      value: newEnquiries,
      hint: `${enquiries.length} total enquiries`,
      href: "/admin/enquiries",
      icon: Inbox,
    },
    {
      label: "Upcoming events",
      value: upcomingCount,
      hint: nextEvent
        ? `Next: ${nextEvent.title} · ${formatEventDate(nextEvent.start_date, nextEvent.end_date)}`
        : "No upcoming event scheduled",
      href: "/admin/events",
      icon: CalendarDays,
    },
    {
      label: "Brands visible",
      value: visibleBrands,
      hint: `${brands.length} brand${brands.length === 1 ? "" : "s"} total`,
      href: "/admin/brands",
      icon: Tags,
    },
    {
      label: "Network profiles",
      value: `${network.activeCount}/${NETWORK_PUBLISH_THRESHOLD}`,
      hint: `${network.countriesCovered} countries covered · ${network.soonCount} recruiting`,
      href: "/admin/team",
      icon: Users,
    },
    {
      label: "Invoices needing action",
      value: invoiceActionCount,
      hint: `${alerts.documentsToSend} to send · ${alerts.unpaidInvoices} awaiting payment · ${alerts.pendingRefunds} refunds`,
      href: "/admin/invoices",
      icon: Receipt,
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Dashboard"
        title="Welcome back"
        description="Manage the tour website, team network and daily operations without touching code."
        actions={
          <>
            <Link href="/admin/pipeline" className="btn btn-secondary btn-sm">
              <ListTodo size={16} /> Open pipeline
            </Link>
            <Link href="/admin/events/new" className="btn btn-primary btn-sm">
              <Plus size={16} /> New event
            </Link>
            <Link href="/admin/brands/new" className="btn btn-secondary btn-sm">
              <Plus size={16} /> New brand
            </Link>
          </>
        }
      />

      {(!hasEmailKey || !notificationRecipient) && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-relaxed text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span>
              <strong>Email notifications are not fully configured.</strong> Enquiries are saved in the inbox.{" "}
              {!notificationRecipient && "Set a notification email in Settings. "}
              {!hasEmailKey && "Add RESEND_API_KEY in Vercel to send email notifications."}
            </span>
          </p>
          <Link href="/admin/settings" className="shrink-0 font-600 text-amber-900 underline underline-offset-2">
            Open settings
          </Link>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => (
          <AdminStatCard
            key={stat.label}
            label={stat.label}
            value={stat.value}
            hint={stat.hint}
            href={stat.href}
            icon={stat.icon}
          />
        ))}
      </div>

      {setupDone < setupItems.length && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand-ink">Setup guide</p>
              <h2 className="mt-1 font-display text-2xl font-800 uppercase text-navy">Finish preparing the tour</h2>
            </div>
            <span className="rounded-full bg-ice px-3 py-1 font-display text-xs font-700 uppercase tracking-[0.08em] text-navy">
              {setupDone}/{setupItems.length} ready
            </span>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {setupItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-sm font-600 transition-colors ${
                  item.done
                    ? "border-emerald-200 bg-emerald-50/60 text-emerald-900"
                    : "border-line bg-white text-navy hover:border-brand/50"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[0.65rem] font-700 ${item.done ? "bg-emerald-600 text-white" : "bg-ice text-muted"}`}>
                    {item.done ? "✓" : "•"}
                  </span>
                  {item.label}
                </span>
                <ArrowRight size={14} className="shrink-0 text-muted" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {attentionCount > 0 && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand-ink">Action queue</p>
              <h2 className="mt-1 font-display text-2xl font-800 uppercase text-navy">Needs attention</h2>
            </div>
            <Link href="/admin/pipeline" className="text-sm font-600 text-brand-ink hover:underline">
              Open pipeline
            </Link>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {attentionGroups.map((group) => (
              <div key={group.label}>
                <p className="font-display text-xs font-700 uppercase tracking-[0.12em] text-muted">{group.label}</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      className={`needs-action flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors hover:bg-ice ${
                        "tone" in item && item.tone === "red"
                          ? "border-red-200 bg-red-50/50"
                          : "border-amber-200 bg-amber-50/40"
                      }`}
                    >
                      <span className="text-sm font-600 leading-tight text-navy">{item.label}</span>
                      <span className="shrink-0 font-display text-xl font-800 text-navy">{item.value}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Recent enquiries</h2>
            <Link href="/admin/enquiries" className="text-sm font-600 text-brand-ink hover:underline">View all</Link>
          </div>
          {enquiries.length === 0 ? (
            <p className="mt-4 rounded-xl bg-ice px-4 py-5 text-sm text-muted">
              No enquiries yet. New brand, club and player messages will appear here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {enquiries.slice(0, 5).map((enquiry) => (
                <li key={enquiry.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-600 text-navy">
                      {enquiry.contact_name}
                      {enquiry.organization ? ` · ${enquiry.organization}` : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {ENQUIRY_TYPE_LABELS[enquiry.type]} · {formatDateTime(enquiry.created_at)}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.68rem] font-700 uppercase tracking-wide ${
                    enquiry.status === "new"
                      ? "bg-brand/10 text-brand-ink"
                      : enquiry.status === "done"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-ice text-muted"
                  }`}>
                    {enquiry.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-800 uppercase text-navy">Upcoming events</h2>
            <Link href="/admin/events" className="text-sm font-600 text-brand-ink hover:underline">Manage events</Link>
          </div>
          {upcomingCount === 0 ? (
            <div className="mt-4 rounded-xl bg-ice px-4 py-5 text-sm text-muted">
              <p>No events scheduled — the website displays “New dates coming soon. Stay tuned.”</p>
              <Link href="/admin/events/new" className="btn btn-primary btn-sm mt-4">
                <Plus size={16} /> Add first event
              </Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {upcomingEvents.slice(0, 5).map((event) => (
                <li key={event.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-600 text-navy">{event.title}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {event.city}, {event.country} · {formatEventDate(event.start_date, event.end_date)}
                    </p>
                  </div>
                  <Link href={`/admin/events/${event.id}`} className="shrink-0 text-sm font-600 text-brand-ink hover:underline">Edit</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
