import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStaffContext } from "@/lib/auth";
import { getEventProposal } from "@/lib/event-proposals";
import { getEventPricingData, getMarketCountries } from "@/lib/event-pricing";
import { countryAllowedByScope, getStaffEffectiveScope } from "@/lib/admin-scope";
import { updateEventProposal } from "@/actions/event-proposals";
import EventProposalForm from "@/components/admin/EventProposalForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Edit event proposal", robots: { index: false, follow: false } };

export default async function StaffEditEventProposalPage({ params }: { params: Promise<{ id: string }> }) {
  const context = await requireStaffContext();
  if (context.role !== "staff" || !context.staff) redirect("/admin/events");
  const { id } = await params;
  const proposal = await getEventProposal(id);
  if (!proposal || proposal.staff_id !== context.staff.id) notFound();
  if (proposal.status === "approved") redirect("/admin/events/propose?error=invalid");
  const [pricing, marketCountries, scope] = await Promise.all([
    getEventPricingData(),
    getMarketCountries(),
    getStaffEffectiveScope(context.staff),
  ]);
  const regions = pricing.rows.filter((region) => scope.regions.includes(region.regionCode));
  const countries = marketCountries.filter((country) => countryAllowedByScope(scope, country));
  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/events/propose" className="text-sm font-600 text-muted hover:text-brand-ink">← Back to events</Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">Edit event proposal</h1>
        <p className="mt-2 text-sm text-muted">Changes to a rejected proposal resubmit it for admin review.</p>
      </div>
      <EventProposalForm
        staffEmail={context.user.email ?? context.staff.email}
        countries={countries}
        regions={regions}
        defaultRegion={proposal.region}
        defaultCountry={proposal.country}
        pricingMap={pricing.map}
        proposal={proposal}
        action={updateEventProposal}
      />
    </div>
  );
}
