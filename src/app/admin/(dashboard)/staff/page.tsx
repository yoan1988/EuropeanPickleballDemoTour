import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getStaffList, getStaffCountryOptions } from "@/lib/admin-crm";
import { getRegions } from "@/lib/regions";
import StaffManager from "@/components/admin/StaffManager";
import CollapsibleCard from "@/components/ui/CollapsibleCard";
import StaffGuideContent from "@/components/admin/StaffGuideContent";
import { BookOpen } from "lucide-react";
import { getStaffSignature } from "@/lib/email-signatures";
import { getStaffEffectiveScopes } from "@/lib/admin-scope";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin - Staff", robots: { index: false, follow: false } };

export default async function AdminStaffPage({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string; error?: string; guide?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const [staff, regions, countryOptions] = await Promise.all([
    getStaffList(),
    getRegions(),
    getStaffCountryOptions(),
  ]);
  const signatures = Object.fromEntries(
    await Promise.all(staff.map(async (member) => [member.id, await getStaffSignature(member.id, member.email)] as const)),
  );
  const scopeMap = await getStaffEffectiveScopes(staff);
  const scopeExclusions = Object.fromEntries(
    Array.from(scopeMap.entries()).map(([id, scope]) => [id, scope.excludedCountries]),
  );
  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand-ink">Team access</p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">Staff</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          Create restricted staff logins. Staff only see enquiries and pipeline records assigned to them, email threads assigned to them or linked to their contacts, and testers in their assigned regions/countries. New contacts can only be created inside their assigned scope and are automatically assigned to the creator + admin.
        </p>
      </div>
      {params.updated && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Staff scope saved.</p>
      )}
      {params.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {params.error === "regions"
            ? "Select at least one region."
            : params.error === "country"
              ? "Country overrides must use known countries from the selected regions."
              : params.error === "conflict"
                ? "One of the selected country overrides is already assigned to another active staff member. Country overrides are exclusive."
                : params.error === "region"
                  ? "Select valid regions from the list."
                  : params.error === "assigned"
                    ? "This staff member still has assigned enquiries, emails, events, proposals or payment requests. Reassign or resolve them before deactivating/deleting."
                    : params.error === "signature_email"
                      ? "Enter a valid signature email address."
                      : "Could not save staff scope. Please try again."}
        </p>
      )}
      <div id="staff-guide">
        <CollapsibleCard
          title="Staff Guide"
          description="Responsibilities, expense rules and 50/50 payout explained — How it works."
          icon={BookOpen}
          defaultOpen={params.guide === "open"}
          openLabel="Open guide"
          closeLabel="Close guide"
        >
          <StaffGuideContent />
        </CollapsibleCard>
      </div>
      <StaffManager
        staff={staff}
        regions={regions}
        countryOptions={countryOptions}
        signatures={signatures}
        scopeExclusions={scopeExclusions}
      />
    </div>
  );
}
