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
  panelTitle1,
  panelTitle2,
  panelText,
  features,
  image,
  imageAlt,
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
}: {
  settings: SiteSettings;
  locale: string;
  eyebrow: string;
  title: string;
  text: string;
  panelTitle1?: string;
  panelTitle2?: string;
  panelText?: string;
  features: string[];
  image: string;
  imageAlt: string;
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
      <main className="bg-white pb-0 pt-28 md:pt-36">
        <section className="container-page pb-20 sm:pb-24">
          <div className="grid items-end gap-8 border-b border-line pb-14 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <span className="eyebrow">{eyebrow}</span>
              <h1 className="display-section mt-4 max-w-4xl text-4xl text-navy sm:text-5xl lg:text-6xl">
                {title}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted">{text}</p>
            </div>
            <div className="lg:col-span-4 lg:text-right">
              <a href="#contact" className="btn btn-primary">
                {cta}
                <ArrowRight size={17} />
              </a>
            </div>
          </div>

          <div className="grid items-center gap-8 pt-16 lg:grid-cols-12 lg:gap-12 lg:pt-20">
            <div className="lg:col-span-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-ice">
                <Image src={image} alt={imageAlt} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-ice p-7 sm:p-10">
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
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                        <Check size={14} strokeWidth={3} />
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
                <a href="#contact" className="btn btn-secondary mt-8">
                  {cta}
                  <ArrowRight size={16} />
                </a>
              </div>
            </div>
          </div>
        </section>

        <div className="border-t border-line">
          <FaqSection
            eyebrow={faqEyebrow}
            title={faqTitle}
            items={faqItems}
            showLabel={faqShowLabel}
            hideLabel={faqHideLabel}
            cta={faqCta}
          />
        </div>

        <section id="contact" className="scroll-mt-24 border-t border-line bg-white py-20 sm:py-24">
          <div className="container-page">
            <div className="max-w-2xl">
              <span className="eyebrow">{contactEyebrow}</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">{contactTitle}</h2>
            </div>
            <ContactForms />
          </div>
        </section>
      </main>
      <Footer settings={settings} locale={locale} />
    </>
  );
}
