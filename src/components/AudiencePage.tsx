import type { ReactNode } from "react";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ContactForms from "@/components/ContactForms";
import FaqSection from "@/components/FaqSection";
import StructuredData from "@/components/StructuredData";
import { SITE_URL } from "@/lib/site";
import type { SiteSettings } from "@/lib/types";

export default function AudiencePage({
  settings,
  locale,
  eyebrow,
  title,
  text,
  heroImage,
  heroImageAlt,
  heroImageWidth,
  heroImageHeight,
  panelTitle1,
  panelTitle2,
  panelText,
  features,
  image,
  imageAlt,
  imageWidth,
  imageHeight,
  cta,
  contactEyebrow,
  contactTitle,
  pagePath,
  faqItems,
  faqEyebrow,
  faqTitle,
  faqShowLabel,
  faqHideLabel,
  faqCta,
  extraSections,
  showPanel = true,
  contactFormOnly,
  heroCta,
  hideExtraDivider = false,
  beforeContact,
}: {
  settings: SiteSettings;
  locale: string;
  eyebrow: string;
  title: string;
  text: string;
  heroImage: string;
  heroImageAlt: string;
  heroImageWidth: number;
  heroImageHeight: number;
  panelTitle1?: string;
  panelTitle2?: string;
  panelText?: string;
  features: string[];
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  cta: string;
  contactEyebrow: string;
  contactTitle: string;
  pagePath: string;
  faqItems: { question: string; answer: string }[];
  faqEyebrow: string;
  faqTitle: string;
  faqShowLabel: string;
  faqHideLabel: string;
  faqCta: { label: string; href: string };
  extraSections?: ReactNode;
  showPanel?: boolean;
  contactFormOnly?: "player" | "brand" | "club";
  heroCta?: { label: string; href: string };
  hideExtraDivider?: boolean;
  beforeContact?: ReactNode;
}) {
  const pageUrl = `${SITE_URL}/${locale}${pagePath}`;
  return (
    <>
      <StructuredData
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              "@id": `${pageUrl}#webpage`,
              url: pageUrl,
              name: title,
              description: text,
              inLanguage: locale,
            },
            {
              "@type": "FAQPage",
              "@id": `${pageUrl}#faq`,
              mainEntity: faqItems.map((item) => ({
                "@type": "Question",
                name: item.question,
                acceptedAnswer: { "@type": "Answer", text: item.answer },
              })),
            },
          ],
        }}
      />
      <Navbar settings={settings} />
      <main className="bg-white">
        <section className="bg-white">
          <div className="container-page flex min-h-[680px] items-center pb-[clamp(3.5rem,6vw,5.5rem)] pt-28 md:min-h-[760px] md:pt-[7.5rem]">
            <div className="grid w-full min-w-0 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 lg:col-span-6">
                <span className="eyebrow">{eyebrow}</span>
                <h1 className="display-hero mt-4 text-[clamp(2.2rem,4.2vw,3.15rem)] text-navy">
                  {title}
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-muted md:text-lg">{text}</p>
                {heroCta && (
                  <a
                    href={heroCta.href}
                    className="btn bg-ball text-navy mt-8 shadow-[0_10px_22px_-14px_rgba(247,211,75,0.85)] hover:bg-[#f7d34b] hover:brightness-95"
                  >
                    {heroCta.label}
                    <ArrowRight size={18} />
                  </a>
                )}
              </div>
              <div className="flex justify-center lg:col-span-6">
                <div
                  className="relative mx-auto w-full overflow-hidden rounded-2xl bg-ice md:max-w-[600px]"
                  style={{ aspectRatio: `${heroImageWidth} / ${heroImageHeight}` }}
                >
                  <Image
                    src={heroImage}
                    alt={heroImageAlt}
                    fill
                    priority
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 100vw, 42vw"
                    className="object-contain"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {extraSections ? (
          <>
            <div className="container-page" aria-hidden="true">
              <div className="border-t border-line" />
            </div>
            {extraSections}
            {showPanel && (
              <div className="container-page" aria-hidden="true">
                <div className="border-t border-line" />
              </div>
            )}
          </>
        ) : showPanel ? (
          <div className="container-page" aria-hidden="true">
            <div className="border-t border-line" />
          </div>
        ) : null}

        {showPanel && (
        <section className="section bg-white">
          <div className="container-page">
            <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-6">
                <div className="rounded-2xl bg-white p-0">
                {panelTitle1 && (
                  <h2 className="display-section text-3xl text-navy sm:text-4xl">
                    {panelTitle1}
                    {panelTitle2 && (
                      <>
                        <br />
                        {panelTitle2}
                      </>
                    )}
                  </h2>
                )}
                {panelText && <p className="mt-4 text-base leading-relaxed text-muted">{panelText}</p>}
                <ul className={`grid gap-3.5 ${panelTitle1 || panelText ? "mt-7" : ""}`}>
                  {features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm font-600 text-navy sm:text-base">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-ink text-white">
                        <Check size={14} strokeWidth={3} />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
                <a
                  href="#contact"
                  className="btn bg-ball text-navy mt-8 shadow-[0_10px_22px_-14px_rgba(247,211,75,0.85)] hover:bg-[#f7d34b] hover:brightness-95"
                >
                  {cta}
                  <ArrowRight size={16} />
                </a>
              </div>
            </div>
            <div className="flex justify-center lg:col-span-6">
              <div
                className="relative mx-auto w-full overflow-hidden rounded-2xl bg-ice md:max-w-[600px]"
                style={{ aspectRatio: `${imageWidth} / ${imageHeight}` }}
              >
                <Image
                  src={image}
                  alt={imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 100vw, 42vw"
                  className="object-contain"
                />
              </div>
            </div>
            </div>
          </div>
        </section>
        )}

        {!showPanel && !hideExtraDivider && (
          <div className="container-page" aria-hidden="true">
            <div className="border-t border-line" />
          </div>
        )}

        <div className={showPanel ? "border-t border-line" : undefined}>
          <FaqSection
            eyebrow={faqEyebrow}
            title={faqTitle}
            items={faqItems}
            showLabel={faqShowLabel}
            hideLabel={faqHideLabel}
            cta={faqCta}
          />
        </div>

        {beforeContact}

        <section id="contact" className="section scroll-mt-24 border-t border-line bg-white">
          <div className="container-page">
            <div className="max-w-2xl">
              <span className="eyebrow">{contactEyebrow}</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">{contactTitle}</h2>
            </div>
            {contactFormOnly && (
              <span
                id={`contact-${contactFormOnly}s`}
                className="block scroll-mt-24"
                aria-hidden="true"
              />
            )}
            <ContactForms only={contactFormOnly} />
          </div>
        </section>
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
