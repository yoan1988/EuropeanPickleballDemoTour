import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getSettings } from "@/lib/data";
import { isConfigured } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How European Pickleball Demo Tour collects, uses and protects personal data submitted through enquiry forms.",
};

export default async function PrivacyPage() {
  const settings = await getSettings();

  return (
    <>
      <Navbar settings={settings} />
      <main className="bg-white pb-20 pt-28 md:pt-36">
        <div className="container-page">
          <span className="eyebrow">Legal</span>
          <h1 className="display-section mt-4 text-4xl text-navy sm:text-5xl">
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm text-muted">
            Last updated: December 2026
          </p>

          <div className="prose-custom mt-8 space-y-7 text-[0.98rem] leading-relaxed text-muted">
            <section>
              <h2 className="font-display text-2xl font-800 uppercase text-navy">
                Who we are
              </h2>
              <p className="mt-2">
                European Pickleball Demo Tour (“we”, “us”, “our”) operates this
                website to present demo events, participating paddle brands and
                related information across Europe. We are responsible for the
                personal data described in this policy.
              </p>
              <p className="mt-2">
                For any privacy request, use our contact form or write to:{" "}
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
                .
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-800 uppercase text-navy">
                Data we collect
              </h2>
              <p className="mt-2">
                When you submit a brand, club or player enquiry form, we collect
                the information you provide: your name, email address,
                organization or brand, country, city, website, Instagram
                profile, preferred dates and your message. For spam prevention
                and security, we also store a hashed version of your IP address
                and your browser user agent with the enquiry.
              </p>
              <p className="mt-2">
                If you contact us through WhatsApp or Instagram, those services
                process your data under their own privacy policies.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-800 uppercase text-navy">
                How and why we use your data
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>To respond to your enquiry and manage our relationship with you.</li>
                <li>To plan demo events with brands, clubs and organizers.</li>
                <li>To protect the website against spam, abuse and unauthorized access.</li>
                <li>To comply with our legal obligations.</li>
              </ul>
              <p className="mt-2">
                We rely on your consent when you submit a form, and on our
                legitimate interests in preventing spam, securing the website
                and responding to business requests. You can withdraw your
                consent at any time.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-800 uppercase text-navy">
                Sharing and storage
              </h2>
              <p className="mt-2">
                We do not sell your personal data. We use trusted service
                providers to host the website and store data: Supabase
                (database, authentication and media storage) and Vercel
                (hosting and deployment). When email notifications are enabled,
                we use Resend to deliver notification emails to our team. These
                providers process data on our instructions.
              </p>
              <p className="mt-2">
                Enquiries are kept only for as long as necessary to handle your
                request and maintain relevant records, then deleted or
                anonymized. You may request deletion at any time.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-800 uppercase text-navy">
                Your rights
              </h2>
              <p className="mt-2">
                Depending on where you live, you may have the right to access,
                correct, delete, restrict or object to processing of your
                personal data, to data portability, and to withdraw consent.
                To exercise these rights, contact us using the details above.
                You also have the right to lodge a complaint with your local
                data protection authority.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-800 uppercase text-navy">
                Cookies
              </h2>
              <p className="mt-2">
                We only use strictly necessary cookies to keep the admin area
                secure. See our{" "}
                <a
                  href="/cookies"
                  className="font-600 text-brand underline underline-offset-2"
                >
                  Cookie Policy
                </a>{" "}
                for details.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-800 uppercase text-navy">
                Changes to this policy
              </h2>
              <p className="mt-2">
                We may update this Privacy Policy from time to time. The latest
                version will always be published on this page.
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer settings={settings} />
    </>
  );
}
