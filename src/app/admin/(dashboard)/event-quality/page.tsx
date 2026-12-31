import type { Metadata } from "next";
import AdminTabs from "@/components/admin/AdminTabs";
import { requireAdmin } from "@/lib/auth";
import { getAdminEventQuality } from "@/lib/tester-analytics";
import { formatEventDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin - Event quality",
  robots: { index: false, follow: false },
};

export default async function AdminEventQualityPage() {
  await requireAdmin();
  const { completedEvents, totalCompletedEvents, totalTestsAllBrands } = await getAdminEventQuality();
  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand-ink">Operations</p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Event quality</h1>
        <p className="mt-2 text-sm text-muted">Completed events, testers and paddle tests. Admin only.</p>
      </div>

      <AdminTabs
        ariaLabel="Events workspace"
        tabs={[
          { href: "/admin/events", label: "Events" },
          { href: "/admin/event-proposals", label: "Proposals" },
          { href: "/admin/event-quality", label: "Quality", active: true },
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Completed events</p>
          <p className="mt-2 font-display text-4xl font-800 text-navy">{totalCompletedEvents}</p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <p className="font-display text-xs font-700 uppercase tracking-[0.1em] text-muted">Total paddle tests — all brands</p>
          <p className="mt-2 font-display text-4xl font-800 text-navy">{totalTestsAllBrands}</p>
        </div>
      </div>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
        <h2 className="font-display text-2xl font-800 uppercase text-navy">Completed events</h2>
        {completedEvents.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
            No completed events yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line font-display text-xs font-700 uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="py-2 pr-3">Event</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Location</th>
                  <th className="py-2 pr-3">Unique testers</th>
                  <th className="py-2">Paddle tests</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {completedEvents.map((event) => (
                  <tr key={event.id}>
                    <td className="py-3 pr-3 font-600 text-navy">{event.title}</td>
                    <td className="py-3 pr-3 text-xs text-muted">{formatEventDate(event.start_date, event.end_date)}</td>
                    <td className="py-3 pr-3 text-xs text-muted">{event.city}, {event.country}</td>
                    <td className="py-3 pr-3 font-600 text-navy">{event.uniqueTesters}</td>
                    <td className="py-3 font-600 text-navy">{event.tests}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
