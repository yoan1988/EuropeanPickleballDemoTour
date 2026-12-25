import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { Mail } from "lucide-react";
import SettingsForm from "@/components/admin/SettingsForm";
import { getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - Settings",
  robots: { index: false, follow: false },
};

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await getSettings();
  const emailConfigured = Boolean(process.env.RESEND_API_KEY);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">
          Configuration
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          Settings
        </h1>
        <p className="mt-2 text-sm text-muted">
          Update contact details, social profiles and key website text. Changes
          appear on the public website immediately.
        </p>
      </div>

      <SettingsForm settings={settings} emailConfigured={emailConfigured} />

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <Mail size={20} />
          </span>
          <div>
            <h2 className="font-display text-xl font-800 uppercase text-navy">
              How enquiry email notifications work
            </h2>
            <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted">
              <p>
                Every submission is always stored in the Enquiries inbox. To
                also receive an email for each new enquiry, add a{" "}
                <code className="rounded bg-ice px-1.5 py-0.5 font-mono text-xs text-navy">
                  RESEND_API_KEY
                </code>{" "}
                environment variable in Vercel (from resend.com) and set your
                notification email above.
              </p>
              <p>
                Optionally add{" "}
                <code className="rounded bg-ice px-1.5 py-0.5 font-mono text-xs text-navy">
                  RESEND_FROM_EMAIL
                </code>{" "}
                once your sending domain is verified. Otherwise notifications
                are sent from hello@pickleballdemotour.com.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
