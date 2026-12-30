import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "lucide-react";
import BrandProfileForm from "@/components/brand/BrandProfileForm";
import BrandAthletesEditor from "@/components/brand/BrandAthletesEditor";
import BrandBillingForm from "@/components/brand/BrandBillingForm";
import BrandPasswordForm from "@/components/brand/BrandPasswordForm";
import CollapsibleCard from "@/components/ui/CollapsibleCard";
import { requireBrand } from "@/lib/brand-auth";
import { getBrandSubmissionHistory, getPendingSubmissions } from "@/lib/brand-portal";
import { formatDateTime } from "@/lib/format";
import { getBrandRejectedSubmissions } from "@/lib/brand-alerts";
import BrandRejectedNotice from "@/components/brand/BrandRejectedNotice";
import { updateBrandLocale } from "@/actions/brand-portal";
import { getI18n } from "@/lib/i18n";
import { getBrandTesterDashboard } from "@/lib/tester-analytics";
import { formatEuros } from "@/lib/pricing";
import { getBrandOnboardingChecklist } from "@/lib/data";
import { getBrandReadiness } from "@/lib/brand-onboarding";
import BrandLaunchChecklist from "@/components/brand/BrandLaunchChecklist";
import BrandToolkit from "@/components/brand/BrandToolkit";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Brand page",
  robots: { index: false, follow: false },
};

export default async function BrandPortalProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; language_error?: string; athletes_submitted?: string }>;
}) {
  const [{ brand }, query] = await Promise.all([requireBrand(), searchParams]);
  const [{ t, languages }, pending, rejected, history, testerDashboard, onboarding] = await Promise.all([
    getI18n("en"),
    getPendingSubmissions(brand.id),
    getBrandRejectedSubmissions(brand.id),
    getBrandSubmissionHistory(brand.id, 10),
    getBrandTesterDashboard(brand.id),
    getBrandOnboardingChecklist(brand.id),
  ]);
  const readiness = getBrandReadiness(brand);
  const portalStage = brand.portal_stage ?? "live";
  const checklistItems = [
    {
      key: "brand-page",
      label: "Complete your brand page",
      description: "Logo and public description are ready. Add your website so players can learn more.",
      href: "/brand-portal",
      done: readiness.hasLogo && readiness.hasDescription,
    },
    {
      key: "demo-paddles",
      label: "Demo paddles received by the tour",
      description: "The tour team registers each demo paddle when it arrives at a shipping hub.",
      href: "/brand-portal/products",
      done: onboarding.hasDemoPaddles,
    },
    {
      key: "paddle-profile",
      label: "Publish your first paddle profile",
      description: "Add description, play style, specs and images, then submit for admin approval.",
      href: "/brand-portal/products",
      done: onboarding.hasPublishedProduct,
    },
    {
      key: "billing-details",
      label: "Complete invoicing details",
      description: "Legal name, billing address, city and country — needed before quotes and invoices.",
      href: "/brand-portal#brand-billing-information",
      done: readiness.billingComplete,
    },
    {
      key: "offer",
      label: "Add a launch offer",
      description: "Optional: a discount code or offer drives testers to buy on your website.",
      href: "/brand-portal/offers",
      done: onboarding.hasActiveOffer,
      optional: true,
    },
    {
      key: "event",
      label: "Select your first event",
      description: portalStage === "live"
        ? "Open an event to see shipping details and confirm your participation."
        : "Preview the calendar now; event selection unlocks when your portal switches to live.",
      href: "/brand-portal/schedule",
      done: onboarding.hasSelectedEvent,
      atLaunch: portalStage !== "live",
    },
  ];
  const pendingProfile = pending.find((item) => item.type === "profile") ?? null;
  const pendingAthletes = pending.find((item) => item.type === "athletes") ?? null;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-xs font-700 uppercase tracking-[0.16em] text-brand-ink">
          Brand page
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          {brand.name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Update your brand presentation. Every change is reviewed by the tour
          admin before it appears on your public brand page.
        </p>
      </div>
      <BrandToolkit page="brand" />
      <BrandLaunchChecklist stage={portalStage} items={checklistItems} />

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-800 uppercase text-navy">Tester performance</h2>
            <p className="mt-1 text-sm text-muted">Players who tested your paddles and declared purchases.</p>
          </div>
          <Link href="/brand-portal/testers" className="btn btn-secondary btn-sm">View testers</Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-ice p-4"><p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Unique testers</p><p className="mt-1 font-display text-3xl font-800 text-navy">{testerDashboard.metrics.uniqueTesters}</p></div>
          <div className="rounded-xl bg-ice p-4"><p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Paddle tests</p><p className="mt-1 font-display text-3xl font-800 text-navy">{testerDashboard.metrics.totalTests}</p></div>
          <div className="rounded-xl bg-ice p-4"><p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Buyers</p><p className="mt-1 font-display text-3xl font-800 text-navy">{testerDashboard.metrics.buyers}</p></div>
          <div className="rounded-xl bg-ice p-4"><p className="text-xs font-700 uppercase tracking-[0.08em] text-muted">Investment per tester</p><p className="mt-1 font-display text-3xl font-800 text-navy">{testerDashboard.metrics.investmentPerTesterCents !== null ? formatEuros(testerDashboard.metrics.investmentPerTesterCents) : "—"}</p></div>
        </div>
      </section>

      {query.saved && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          Email language saved.
        </div>
      )}
      {query.athletes_submitted && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800">
          Athlete changes submitted for admin approval.
        </div>
      )}
      {query.language_error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Could not save the email language. Please try again.
        </div>
      )}
      <BrandRejectedNotice
        items={rejected.profile}
        actionNote="Update your brand page below and submit it again for admin approval."
      />
      <div id="brand-billing-information">
        <CollapsibleCard
          title="Invoicing information"
          description="Legal and billing details used on your quotes and invoices."
          icon={Receipt}
          openLabel="Edit invoicing information"
          closeLabel="Close invoicing information"
        >
          <BrandBillingForm brand={brand} />
        </CollapsibleCard>
      </div>
      <BrandProfileForm
        brand={brand}
        pendingProfile={pendingProfile}
        rejectedProfile={rejected.profile[0] ?? null}
      />
      <BrandAthletesEditor
        key={pendingAthletes?.id ?? rejected.athletes[0]?.id ?? "approved"}
        brandAthletes={(brand.athletes ?? []).map((athlete) => ({
          id: athlete.id,
          name: athlete.name,
          photo_url: athlete.photo_url,
          instagram: athlete.instagram,
        }))}
        pendingSubmission={pendingAthletes}
        rejectedSubmission={rejected.athletes[0] ?? null}
      />
      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          {t("brandPortal.emailLanguage")}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {t("brandPortal.emailLanguageHelp")}
        </p>
        <form action={updateBrandLocale} className="mt-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="admin-label" htmlFor="brand-email-language">
              {t("brandPortal.emailLanguage")}
            </label>
            <select
              id="brand-email-language"
              name="locale"
              defaultValue={brand.locale ?? "en"}
              className="admin-input min-w-[12rem]"
            >
              {languages.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.native_name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            {t("brandPortal.saveLanguage")}
          </button>
        </form>
      </section>
      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">Portal password</h2>
        <p className="mt-1 text-sm text-muted">Change the password used to sign in to this brand portal.</p>
        <BrandPasswordForm />
      </section>
      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Submission history
        </h2>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No submissions yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-line text-sm">
            {history.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-600 text-navy">{item.type.replaceAll("_", " ")}</span>
                  {item.rejection_reason && item.status === "rejected" && (
                    <p className="text-xs text-red-700">{item.rejection_reason}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="rounded-full bg-ice px-2 py-0.5 font-700 uppercase text-navy">{item.status.replaceAll("_", " ")}</span>
                  <span>{formatDateTime(item.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
