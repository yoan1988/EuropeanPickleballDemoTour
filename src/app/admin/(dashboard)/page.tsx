import type { Metadata } from "next";
import { requireStaffContext } from "@/lib/auth";
import StaffOverview from "@/components/admin/StaffOverview";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Inbox,
  ListTodo,
  Plus,
  Settings,
  Tags,
} from "lucide-react";
import {
  getAdminBrands,
  getAdminEnquiries,
  getAdminEvents,
  getSettings,
  ENQUIRY_TYPE_LABELS,
} from "@/lib/data";
import { formatDateTime, formatEventDate } from "@/lib/format";
import { getAdminAlertCounts } from "@/lib/alerts";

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
  const [events, brands, enquiries, settings] = await Promise.all([
    getAdminEvents(),
    getAdminBrands(),
    getAdminEnquiries(),
    getSettings(),
  ]);

  const alerts = await getAdminAlertCounts();
  const attention = [
    {
      label: "New enquiries to process",
      value: alerts.newEnquiries,
      href: "/admin/enquiries?status=new",
      tone: "blue",
    },
    {
      label: "Approvals waiting",
      value: alerts.approvals,
      href: "/admin/approvals",
      tone: "amber",
    },
    {
      label: "Documents to send",
      value: alerts.documentsToSend,
      href: "/admin/invoices?status=requested",
      tone: "amber",
    },
    {
      label: "Sent invoices awaiting payment",
      value: alerts.unpaidInvoices,
      href: "/admin/invoices?status=sent",
      tone: "amber",
    },
    {
      label: "Refunds to process",
      value: alerts.pendingRefunds,
      href: "/admin/invoices?tab=refunds",
      tone: "amber",
    },
    {
      label: "Settlements to finalize",
      value: alerts.readySettlements,
      href: "/admin/accounting?tab=settlements",
      tone: "blue",
    },
    {
      label: "Overdue follow-ups",
      value: alerts.overdueFollowups,
      href: "/admin/pipeline?next_action=overdue",
      tone: "red",
    },
    {
      label: "Due today",
      value: alerts.dueToday,
      href: "/admin/pipeline?next_action=today",
      tone: "amber",
    },
    {
      label: "Unread internal notes",
      value: alerts.unreadNotes,
      href: "/admin/pipeline?type=note&unread=1",
      tone: "amber",
    },
    {
      label: "Inbound emails awaiting staff owner",
      value: alerts.inboxAwaitingOwner,
      href: "/admin/emails?direction=inbound&visibility=admin_only&handled=unhandled",
      tone: "blue",
    },
    {
      label: "Failed outbound emails",
      value: alerts.failedEmails,
      href: "/admin/emails?status=failed",
      tone: "red",
    },
    {
      label: "Event proposals to review",
      value: alerts.eventProposals,
      href: "/admin/event-proposals",
      tone: "amber",
    },
    {
      label: "New job applications",
      value: alerts.newJobApplications,
      href: "/admin/hiring?tab=applications&status=new",
      tone: "blue",
    },
    {
      label: "Expenses to review",
      value: alerts.expensesToReview,
      href: "/admin/accounting?tab=expenses&status=pending_review",
      tone: "amber",
    },
    {
      label: "Staff payment requests to pay",
      value: alerts.staffPaymentRequests,
      href: "/admin/accounting?tab=payments#staff-payment-requests",
      tone: "amber",
    },
    {
      label: "Setup to complete",
      value: alerts.eventSetupMissing + alerts.invoicingSetupMissing,
      href:
        alerts.eventSetupMissing > 0
          ? "/admin/events?needs_setup=1"
          : "/admin/settings?tab=invoicing",
      tone: "amber",
    },
  ].filter((item) => item.value > 0);
  const upcomingCount = events.filter((event) => event.status === "upcoming").length;
  const visibleBrands = brands.filter((brand) => brand.visible).length;
  const newEnquiries = alerts.newEnquiries;
  const hasEmailKey = Boolean(process.env.RESEND_API_KEY);
  const notificationRecipient = settings.notificationEmail || settings.contactEmail;

  const stats = [
    {
      label: "Events",
      value: events.length,
      hint: `${upcomingCount} upcoming`,
      href: "/admin/events",
      icon: CalendarDays,
    },
    {
      label: "Brands",
      value: brands.length,
      hint: `${visibleBrands} visible on site`,
      href: "/admin/brands",
      icon: Tags,
    },
    {
      label: "New enquiries",
      value: newEnquiries,
      hint: `${enquiries.length} total`,
      href: "/admin/enquiries",
      icon: Inbox,
    },
    {
      label: "Email notifications",
      value: hasEmailKey && notificationRecipient ? "On" : "Off",
      hint:
        hasEmailKey && notificationRecipient
          ? "Enquiries trigger an email"
          : "Add RESEND_API_KEY + email",
      href: "/admin/settings",
      icon: Settings,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand-ink">
            Dashboard
          </p>
          <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-muted">
            Manage the tour website without touching code.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/pipeline" className="btn btn-secondary btn-sm">
            <ListTodo size={16} />
            Open pipeline
          </Link>
          <Link href="/admin/events/new" className="btn btn-primary btn-sm">
            <Plus size={16} />
            New event
          </Link>
          <Link href="/admin/brands/new" className="btn btn-secondary btn-sm">
            <Plus size={16} />
            New brand
          </Link>
        </div>
      </div>

      {(!hasEmailKey || !notificationRecipient) && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-relaxed text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span>
              <strong>Email notifications are not fully configured.</strong>{" "}
              Enquiries are saved in the inbox.{" "}
              {!notificationRecipient && "Set a notification email in Settings. "}
              {!hasEmailKey &&
                "Add RESEND_API_KEY in Vercel to send email notifications."}
            </span>
          </p>
          <Link
            href="/admin/settings"
            className="shrink-0 font-600 text-amber-900 underline underline-offset-2"
          >
            Open settings
          </Link>
        </div>
      )}

      {attention.length > 0 && (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-display text-xs font-700 uppercase tracking-[0.14em] text-brand-ink">Action queue</p>
              <h2 className="mt-1 font-display text-2xl font-800 uppercase text-navy">Needs attention</h2>
            </div>
            <Link href="/admin/pipeline" className="text-sm font-600 text-brand-ink hover:underline">Open pipeline</Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {attention.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`needs-action flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-ice ${
                  item.tone === "red" ? "border-red-200 bg-red-50/50" : item.tone === "amber" ? "border-amber-200 bg-amber-50/50" : "border-brand/20 bg-brand/5"
                }`}
              >
                <span className="text-sm font-600 text-navy">{item.label}</span>
                <span className="font-display text-2xl font-800 text-navy">{item.value}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="gap-4 sm:grid-cols-2 xl:grid-cols-4 grid">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="rounded-2xl border border-line bg-white p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand-ink">
                  <Icon size={20} />
                </span>
                <ArrowRight size={16} className="text-muted" />
              </div>
              <p className="mt-4 font-display text-4xl font-800 leading-none text-navy">
                {stat.value}
              </p>
              <p className="mt-2 font-display text-sm font-700 uppercase tracking-[0.1em] text-navy">
                {stat.label}
              </p>
              <p className="mt-1 text-xs text-muted">{stat.hint}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-800 uppercase text-navy">
              Recent enquiries
            </h2>
            <Link
              href="/admin/enquiries"
              className="text-sm font-600 text-brand-ink hover:underline"
            >
              View all
            </Link>
          </div>
          {enquiries.length === 0 ? (
            <p className="mt-4 rounded-xl bg-ice px-4 py-5 text-sm text-muted">
              No enquiries yet. New brand, club and player messages will appear
              here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {enquiries.slice(0, 5).map((enquiry) => (
                <li
                  key={enquiry.id}
                  className="flex items-start justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-600 text-navy">
                      {enquiry.contact_name}
                      {enquiry.organization ? ` · ${enquiry.organization}` : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {ENQUIRY_TYPE_LABELS[enquiry.type]} ·{" "}
                      {formatDateTime(enquiry.created_at)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.68rem] font-700 uppercase tracking-wide ${
                      enquiry.status === "new"
                        ? "bg-brand/10 text-brand-ink"
                        : enquiry.status === "done"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {enquiry.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-800 uppercase text-navy">
              Upcoming events
            </h2>
            <Link
              href="/admin/events"
              className="text-sm font-600 text-brand-ink hover:underline"
            >
              Manage events
            </Link>
          </div>
          {upcomingCount === 0 ? (
            <div className="mt-4 rounded-xl bg-ice px-4 py-5 text-sm text-muted">
              <p>
                No events scheduled-the website displays “New dates coming
                soon. Stay tuned.”
              </p>
              <Link
                href="/admin/events/new"
                className="btn btn-primary btn-sm mt-4"
              >
                <Plus size={16} />
                Add first event
              </Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {events
                .filter((event) => event.status === "upcoming")
                .slice(0, 5)
                .map((event) => (
                  <li
                    key={event.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-600 text-navy">
                        {event.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {event.city}, {event.country} ·{" "}
                        {formatEventDate(event.start_date, event.end_date)}
                      </p>
                    </div>
                    <Link
                      href={`/admin/events/${event.id}`}
                      className="shrink-0 text-sm font-600 text-brand-ink hover:underline"
                    >
                      Edit
                    </Link>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
