import { ArrowRight, Plus } from "lucide-react";

interface FaqItem {
  question: string;
  answer: string;
}

export default function FaqSection({
  eyebrow,
  title,
  items,
  cta,
}: {
  eyebrow: string;
  title: string;
  items: FaqItem[];
  showLabel?: string;
  hideLabel?: string;
  cta?: { label: string; href: string };
}) {
  return (
    <section id="faq" className="section bg-white">
      <div className="container-page">
        <details className="faq-main group">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-5 [&::-webkit-details-marker]:hidden">
            <div className="max-w-2xl">
              <span className="eyebrow">{eyebrow}</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                {title}
              </h2>
            </div>
            <span className="faq-toggle-icon mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white">
              <Plus size={22} strokeWidth={2.4} />
            </span>
          </summary>
          <div className="mt-8 flex flex-col gap-4">
            {items.map((item) => (
              <details
                key={item.question}
                className="faq-item rounded-2xl border border-line bg-white transition-colors open:border-brand"
                open
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-5 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 font-display text-xl font-800 uppercase leading-tight text-navy">
                    {item.question}
                  </span>
                  <span className="faq-toggle-icon flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                    <Plus size={15} strokeWidth={2.6} />
                  </span>
                </summary>
                <div className="border-t border-line px-5 pb-5 pt-4 text-sm leading-relaxed text-muted">
                  {item.answer}
                </div>
              </details>
            ))}
            {cta && (
              <div className="mt-4">
                <a href={cta.href} className="btn btn-secondary">
                  {cta.label}
                  <ArrowRight size={16} />
                </a>
              </div>
            )}
          </div>
        </details>
      </div>
    </section>
  );
}
