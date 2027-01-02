import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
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
    path: "/terms",
    title: t("meta.terms.title"),
    description: t("meta.terms.description"),
    siteName: t("site.name"),
  });
}

export default async function TermsPage({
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
            {t("terms.title")}
          </h1>
          <p className="mt-3 text-sm text-muted">{t("terms.updated")}</p>
          <div className="prose-custom mt-8 max-w-4xl space-y-7 text-[0.98rem] leading-relaxed text-muted">
            <p>{t("terms.intro")}</p>
            <section>
              <h2 className={heading}>{t("terms.website.title")}</h2>
              <p className="mt-2">{t("terms.website.p1")}</p>
              <p className="mt-2">{t("terms.website.p2")}</p>
            </section>
            <section>
              <h2 className={heading}>{t("terms.brand.title")}</h2>
              <p className="mt-2">{t("terms.brand.p1")}</p>
              <p className="mt-2">{t("terms.brand.p2")}</p>
            </section>
            <section>
              <h2 className={heading}>{t("terms.events.title")}</h2>
              <p className="mt-2">{t("terms.events.p1")}</p>
              <p className="mt-2">{t("terms.events.p2")}</p>
            </section>
            <section>
              <h2 className={heading}>{t("terms.equipment.title")}</h2>
              <p className="mt-2">{t("terms.equipment.p1")}</p>
              <p className="mt-2">{t("terms.equipment.p2")}</p>
              <p className="mt-2">{t("terms.equipment.p3")}</p>
              <p className="mt-2">{t("terms.equipment.p4")}</p>
            </section>
            <section>
              <h2 className={heading}>{t("terms.general.title")}</h2>
              <p className="mt-2">{t("terms.general.p1")}</p>
              <p className="mt-2">{t("terms.general.p2")}</p>
            </section>
            <section>
              <h2 className={heading}>{t("terms.contact.title")}</h2>
              <p className="mt-2">
                {t("terms.contact.p1")}{" "}
                {isConfigured(settings.contactEmail) ? (
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="font-600 text-brand underline underline-offset-2"
                  >
                    {settings.contactEmail}
                  </a>
                ) : (
                  <span>{t("privacy.emailPlaceholder")}</span>
                )}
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
