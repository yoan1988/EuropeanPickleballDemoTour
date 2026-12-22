import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getSettings } from "@/lib/data";
import { isConfigured } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "How European Pickleball Demo Tour uses cookies and similar technologies.",
};

export default async function CookiePolicyPage() {
  const settings = await getSettings();

  return (
    <>
      <Navbar settings={settings} />
      <main className="bg-white pb-20 pt-28 md:pt-36">
        <div className="container-page">
          <span className="eyebrow">Legal</span>
          <h1 className="display-section mt-4 text-4xl text-navy sm:text-5xl">
            Cookie Policy
          </h1>
          <p className="mt-3 text-sm text-muted">
            Last updated: December 2026
          </p>

          <div className="mt-8 space-y-7 text-[0.98rem] leading-relaxed text-muted">
            <section>
              <h2 className="font-display text-2xl font-800 uppercase text-navy">
                What cookies we use
              </h2>
              <p className="mt-2">
                This website does not use advertising, tracking or analytics
                cookies. We only use strictly necessary cookies and similar
                storage to keep the private admin dashboard secure after an
                administrator signs in.
              </p>
              <div className="mt-4 overflow-hidden rounded-2xl border border-line">
                <table className="w-full text-left text-sm">
                  <thead className="bg-ice text-navy">
                    <tr>
                      <th className="px-4 py-3 font-600">Cookie / storage</th>
                      <th className="px-4 py-3 font-600">Purpose</th>
                      <th className="px-4 py-3 font-600">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line bg-white">
                    <tr>
                      <td className="px-4 py-3 font-500 text-navy">
                        Supabase auth session
                      </td>
                      <td className="px-4 py-3">
                        Keeps the admin dashboard signed in securely.
                      </td>
                      <td className="px-4 py-3">
                        Session / until sign-out
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-sm">
                These cookies are set only for the admin area and are strictly
                necessary for authentication. They are not used to track
                visitors on the public website.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-800 uppercase text-navy">
                Third-party services
              </h2>
              <p className="mt-2">
                Our hosting provider (Vercel) and database provider (Supabase)
                may process technical data needed to deliver the website
                securely. Links to WhatsApp and Instagram take you to external
                platforms that have their own cookie and privacy policies.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-800 uppercase text-navy">
                Managing cookies
              </h2>
              <p className="mt-2">
                You can block or delete cookies through your browser settings.
                Blocking strictly necessary cookies may prevent access to the
                admin dashboard. Because we do not use optional cookies, no
                cookie consent banner is displayed.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-800 uppercase text-navy">
                Contact
              </h2>
              <p className="mt-2">
                Questions about this policy? Use our contact form or write to:{" "}
                {isConfigured(settings.contactEmail) ? (
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="font-600 text-brand underline underline-offset-2"
                  >
                    {settings.contactEmail}
                  </a>
                ) : (
                  <span className="rounded border border-dashed border-line bg-ice px-2 py-0.5 text-sm text-navy">
                    email placeholder - to be configured
                  </span>
                )}
                . See also our{" "}
                <a
                  href="/privacy"
                  className="font-600 text-brand underline underline-offset-2"
                >
                  Privacy Policy
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer settings={settings} />
    </>
  );
}
