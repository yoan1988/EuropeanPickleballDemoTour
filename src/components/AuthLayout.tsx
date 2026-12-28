import type { ReactNode } from "react";
import Logo from "@/components/Logo";

export default function AuthLayout({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand/40 blur-3xl"
        />
        <div className="hero-court-lines pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative">
          <Logo variant="light" alt="Pickleball Demo Tour" />
        </div>
        <div className="relative max-w-md">
          <p className="font-display text-sm font-700 uppercase tracking-[0.2em] text-white">
            {eyebrow}
          </p>
          <h2 className="display-section mt-3 text-5xl">{title}</h2>
          <p className="mt-4 text-base leading-relaxed text-white/70">
            {description}
          </p>
        </div>
        <p className="relative text-xs text-white/40">
          Pickleball Demo Tour - Always try before making a decision.
        </p>
      </section>
      <section className="flex flex-col items-center justify-center bg-white px-5 py-12">
        <div className="mb-8 lg:hidden">
          <Logo alt="Pickleball Demo Tour" />
        </div>
        {children}
      </section>
    </main>
  );
}
