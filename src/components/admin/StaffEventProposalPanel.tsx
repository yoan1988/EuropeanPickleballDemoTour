"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import EventProposalForm from "@/components/admin/EventProposalForm";
import type { ShippingLocation } from "@/lib/types";
import type { MarketCountry } from "@/lib/event-pricing";

export default function StaffEventProposalPanel({
  staffEmail,
  countries,
  regions,
  defaultRegion,
  defaultCountry,
  pricingMap,
  shippingLocations,
}: {
  staffEmail: string;
  countries: MarketCountry[];
  regions: { regionCode: string; regionName: string }[];
  defaultRegion?: string;
  defaultCountry?: string;
  pricingMap: Record<string, number>;
  shippingLocations: ShippingLocation[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-800 uppercase text-navy">Propose an event</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Submit a complete event proposal inside your assigned region and country scope. Admin receives a dashboard notification and approves or rejects it.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="staff-proposal-form"
          className="btn btn-primary btn-sm"
        >
          {open ? <X size={15} /> : <Plus size={15} />}
          {open ? "Close form" : "Propose an event"}
        </button>
      </div>
      {open && (
        <div id="staff-proposal-form" className="mt-5 border-t border-line pt-5">
          {countries.length === 0 || regions.length === 0 ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Your staff account has no allowed region/country scope for event proposals. Contact an administrator to update your staff scope.
            </p>
          ) : (
            <EventProposalForm
              staffEmail={staffEmail}
              countries={countries}
              regions={regions}
              defaultRegion={defaultRegion}
              defaultCountry={defaultCountry}
              pricingMap={pricingMap}
              shippingLocations={shippingLocations}
            />
          )}
        </div>
      )}
    </section>
  );
}
