import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { localePath } from "@/lib/i18n-shared";
import { isConfigured } from "@/lib/settings";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await getI18n(locale);
  return buildPageMetadata({
    locale,
    path: "/cookies",
    title: t("meta.cookies.title"),
    description: t("meta.cookies.description"),
    siteName: t("site.name"),
  });
}

export default async function CookiePolicyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [{ t }, settings] = await Promise.all([getI18n(locale), getSettings(locale)]);
  const heading = "font-display text-2xl font-800 uppercase text-navy";

  return (
    <>
      <Navbar settings={settings} />
      <main className="bg-white pb-20 pt-28 md:pt-36">
        <div className="container-page">
          <span className="eyebrow">{t("legal.eyebrow")}</span>
          <h1 className="display-section mt-4 text-4xl text-navy sm:text-5xl">
            {t("cookies.title")}
          </h1>
          <p className="mt-3 text-sm text-muted">{t("cookies.updated")}</p>

          <div className="mt-8 space-y-7 text-[0.98rem] leading-relaxed text-muted">
            <section>
              <h2 className={heading}>{t("cookies.what.title")}</h2>
              <p className="mt-2">{t("cookies.what.p1")}</p>
              <div className="mt-4 overflow-hidden rounded-2xl border border-line">
                <table className="w-full text-left text-sm">
                  <thead className="bg-ice text-navy">
                    <tr>
                      <th className="px-4 py-3 font-600">{t("cookies.table.cookie")}</th>
                      <th className="px-4 py-3 font-600">{t("cookies.table.purpose")}</th>
                      <th className="px-4 py-3 font-600">{t("cookies.table.duration")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line bg-white">
                    <tr>
                      <td className="px-4 py-3 font-500 text-navy">pdt_cookie_consent</td>
                      <td className="px-4 py-3">{t("cookies.table.consentPurpose")}</td>
                      <td className="px-4 py-3">{t("cookies.table.consentDuration")}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-500 text-navy">NEXT_LOCALE</td>
                      <td className="px-4 py-3">{t("cookies.table.localePurpose")}</td>
                      <td className="px-4 py-3">{t("cookies.table.localeDuration")}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-500 text-navy">
                        {t("cookies.table.session")}
                      </td>
                      <td className="px-4 py-3">{t("cookies.table.sessionPurpose")}</td>
                      <td className="px-4 py-3">{t("cookies.table.sessionDuration")}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-sm">{t("cookies.what.p2")}</p>
            </section>

            <section>
              <h2 className={heading}>{t("cookies.third.title")}</h2>
              <p className="mt-2">{t("cookies.third.p1")}</p>
            </section>

            <section>
              <h2 className={heading}>{t("cookies.manage.title")}</h2>
              <p className="mt-2">{t("cookies.manage.p1")}</p>
            </section>

            <section>
              <h2 className={heading}>{t("cookies.contact.title")}</h2>
              <p className="mt-2">
                {t("cookies.contact.p1")}{" "}
                {isConfigured(settings.contactEmail) ? (
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="font-600 text-brand-ink underline underline-offset-2"
                  >
                    {settings.contactEmail}
                  </a>
                ) : (
                  <span className="rounded border border-dashed border-line bg-ice px-2 py-0.5 text-sm text-navy">
                    {t("cookies.emailPlaceholder")}
                  </span>
                )}
                . {t("cookies.contact.p2")}{" "}
                <Link
                  href={localePath(locale, "/privacy")}
                  className="font-600 text-brand-ink underline underline-offset-2"
                >
                  {t("cookies.contact.privacy")}
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
