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
          <summary className="flex cursor-pointer list-none items-end justify-between gap-5 [&::-webkit-details-marker]:hidden">
            <div className="max-w-2xl">
              <span className="eyebrow">{eyebrow}</span>
              <h2 className="display-section mt-3 text-4xl text-navy sm:text-5xl">
                {title}
              </h2>
            </div>
            <span className="pulse-plus flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-ink text-white">
              <span className="faq-toggle-icon inline-flex">
                <Plus size={22} strokeWidth={2.4} />
              </span>
            </span>
          </summary>
          <div className="mt-8 border-t border-line">
            {items.map((item) => (
              <div key={item.question} className="border-b border-line py-5">
                <h3 className="font-display text-xl font-800 uppercase leading-tight text-navy">
                  {item.question}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.answer}</p>
              </div>
            ))}
          </div>
          {cta && (
            <div className="mt-6">
              <a href={cta.href} className="btn btn-secondary">
                {cta.label}
                <ArrowRight size={16} />
              </a>
            </div>
          )}
        </details>
      </div>
    </section>
  );
}
