import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getEventProposal } from "@/lib/event-proposals";
import { getEventPricingData, getMarketCountries } from "@/lib/event-pricing";
import { adminUpdateEventProposal } from "@/actions/event-proposals";
import EventProposalForm from "@/components/admin/EventProposalForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Edit event proposal", robots: { index: false, follow: false } };

export default async function AdminEditEventProposalPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const proposal = await getEventProposal(id);
  if (!proposal) notFound();
  if (proposal.status !== "pending") redirect("/admin/event-proposals?error=invalid");
  const [pricing, marketCountries] = await Promise.all([getEventPricingData(), getMarketCountries()]);
  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/event-proposals" className="text-sm font-600 text-muted hover:text-brand-ink">← Back to proposals</Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">Edit event proposal</h1>
        <p className="mt-2 text-sm text-muted">Correct the proposal before approving it for {proposal.staff_email ?? "staff"}.</p>
      </div>
      <EventProposalForm
        staffEmail={proposal.staff_email ?? "Staff"}
        countries={marketCountries}
        regions={pricing.rows}
        defaultRegion={proposal.region}
        defaultCountry={proposal.country}
        pricingMap={pricing.map}
        proposal={proposal}
        action={adminUpdateEventProposal}
      />
    </div>
  );
}
