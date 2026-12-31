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
    path: "/privacy",
    title: t("meta.privacy.title"),
    description: t("meta.privacy.description"),
    siteName: t("site.name"),
  });
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [{ t }, settings] = await Promise.all([getI18n(locale), getSettings(locale)]);
  const heading = "font-display text-2xl font-800 uppercase text-navy";
  const subheading = "font-display text-lg font-800 uppercase text-navy";

  return (
    <>
      <Navbar settings={settings} />
      <main className="bg-white pb-20 pt-28 md:pt-36">
        <div className="container-page">
          <span className="eyebrow">{t("legal.eyebrow")}</span>
          <h1 className="display-section mt-4 text-4xl text-navy sm:text-5xl">
            {t("privacy.title")}
          </h1>
          <p className="mt-3 text-sm text-muted">{t("privacy.updated")}</p>

          <div className="prose-custom mt-8 space-y-7 text-[0.98rem] leading-relaxed text-muted">
            <section>
              <h2 className={heading}>{t("privacy.who.title")}</h2>
              <p className="mt-2">{t("privacy.who.p1")}</p>
              <p className="mt-2">{t("privacy.who.p2")}</p>
              <p className="mt-2">
                {t("privacy.who.contact")}{" "}
                {isConfigured(settings.contactEmail) ? (
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="font-600 text-brand-ink underline underline-offset-2"
                  >
                    {settings.contactEmail}
                  </a>
                ) : (
                  <span className="rounded border border-dashed border-line bg-ice px-2 py-0.5 text-sm text-navy">
                    {t("privacy.emailPlaceholder")}
                  </span>
                )}
                .
              </p>
            </section>

            <section>
              <h2 className={heading}>{t("privacy.data.title")}</h2>
              <p className="mt-2">{t("privacy.data.p1")}</p>
              {(
                [
                  ["visitors", 1],
                  ["players", 2],
                  ["clubs", 1],
                  ["brands", 2],
                  ["career", 2],
                  ["network", 2],
                  ["comms", 1],
                  ["events", 1],
                ] as const
              ).map(([key, count]) => (
                <div key={key} className="mt-5">
                  <h3 className={subheading}>{t(`privacy.data.${key}.title`)}</h3>
                  {Array.from({ length: count }, (_, index) => (
                    <p key={index} className="mt-2">
                      {t(`privacy.data.${key}.p${index + 1}`)}
                    </p>
                  ))}
                </div>
              ))}
            </section>

            <section>
              <h2 className={heading}>{t("privacy.use.title")}</h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((index) => (
                  <li key={index}>{t(`privacy.use.li${index}`)}</li>
                ))}
              </ul>
              <p className="mt-2">{t("privacy.use.p1")}</p>
            </section>

            <section>
              <h2 className={heading}>{t("privacy.legal.title")}</h2>
              <p className="mt-2">{t("privacy.legal.p1")}</p>
              <p className="mt-2">{t("privacy.legal.p2")}</p>
            </section>

            <section>
              <h2 className={heading}>{t("privacy.sharing.title")}</h2>
              <p className="mt-2">{t("privacy.sharing.p1")}</p>
              <p className="mt-2">{t("privacy.sharing.p2")}</p>
              <p className="mt-2">{t("privacy.sharing.p3")}</p>
            </section>

            <section>
              <h2 className={heading}>{t("privacy.retention.title")}</h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                {[1, 2, 3, 4, 5, 6].map((index) => (
                  <li key={index}>{t(`privacy.retention.li${index}`)}</li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className={heading}>{t("privacy.security.title")}</h2>
              <p className="mt-2">{t("privacy.security.p1")}</p>
            </section>

            <section>
              <h2 className={heading}>{t("privacy.cookies.title")}</h2>
              <p className="mt-2">
                {t("privacy.cookies.p1")}{" "}
                <Link
                  href={localePath(locale, "/cookies")}
                  className="font-600 text-brand-ink underline underline-offset-2"
                >
                  {t("privacy.cookies.link")}
                </Link>{" "}
                {t("privacy.cookies.p2")}
              </p>
            </section>

            <section>
              <h2 className={heading}>{t("privacy.rights.title")}</h2>
              <p className="mt-2">{t("privacy.rights.p1")}</p>
              <p className="mt-2">{t("privacy.rights.p2")}</p>
            </section>

            <section>
              <h2 className={heading}>{t("privacy.automated.title")}</h2>
              <p className="mt-2">{t("privacy.automated.p1")}</p>
            </section>

            <section>
              <h2 className={heading}>{t("privacy.children.title")}</h2>
              <p className="mt-2">{t("privacy.children.p1")}</p>
            </section>

            <section>
              <h2 className={heading}>{t("privacy.changes.title")}</h2>
              <p className="mt-2">{t("privacy.changes.p1")}</p>
            </section>

            <section>
              <h2 className={heading}>{t("privacy.contact.title")}</h2>
              <p className="mt-2">
                {t("privacy.contact.p1")}{" "}
                {isConfigured(settings.contactEmail) ? (
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="font-600 text-brand-ink underline underline-offset-2"
                  >
                    {settings.contactEmail}
                  </a>
                ) : (
                  <span className="rounded border border-dashed border-line bg-ice px-2 py-0.5 text-sm text-navy">
                    {t("privacy.emailPlaceholder")}
                  </span>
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
