import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireStaffContext } from "@/lib/auth";
import { getRegions } from "@/lib/regions";
import { getStaffCountryOptions, getStaffList } from "@/lib/admin-crm";
import { getMarketCountries } from "@/lib/event-pricing";
import {
  countryAllowedByScope,
  getStaffEffectiveScope,
} from "@/lib/admin-scope";
import AddContactForm from "@/components/admin/AddContactForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Add contact", robots: { index: false, follow: false } };

export default async function AdminNewContactPage() {
  const context = await requireStaffContext();
  const [allRegions, allCountryOptions, staffList, marketCountries] = await Promise.all([
    getRegions(),
    getStaffCountryOptions(),
    context.role === "admin" ? getStaffList() : Promise.resolve([]),
    context.role === "staff" ? getMarketCountries() : Promise.resolve([]),
  ]);
  const staffScope =
    context.role === "staff" ? await getStaffEffectiveScope(context.staff) : null;
  const regions = staffScope
    ? allRegions.filter((region) => staffScope.regions.includes(region.code))
    : allRegions;
  const allowedCountryNames = staffScope
    ? new Set(
        marketCountries
          .filter((country) => countryAllowedByScope(staffScope, country))
          .map((country) => country.name.trim().toLowerCase()),
      )
    : null;
  const countryOptions = allowedCountryNames
    ? allCountryOptions.filter((country) => allowedCountryNames.has(country.trim().toLowerCase()))
    : allCountryOptions;
  const staffCountries =
    context.role === "staff" ? context.staff?.countries ?? [] : [];

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/pipeline" className="inline-flex items-center gap-1.5 text-sm font-600 text-muted hover:text-brand-ink">
          <ArrowLeft size={16} /> Back to pipeline
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">Add contact</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          New contacts are created as Not done and appear immediately in the pipeline and contacts directory.
        </p>
        {context.role === "staff" && (
          <p className="mt-2 max-w-2xl text-xs text-muted">
            You can only add contacts inside your assigned regions and countries.
          </p>
        )}
      </div>
      <AddContactForm
        regions={regions}
        countryOptions={countryOptions}
        staffCountries={staffCountries}
        staffList={staffList}
        autoAssignStaff={context.role === "staff"}
      />
    </div>
  );
}
