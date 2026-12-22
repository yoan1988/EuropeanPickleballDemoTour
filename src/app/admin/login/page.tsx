import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Logo from "@/components/Logo";
import LoginForm from "@/components/admin/LoginForm";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/admin");

  return (
    <main className="grid min-h-screen bg-ice lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand/40 blur-3xl"
        />
        <div className="hero-court-lines pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative">
          <Logo variant="light" />
        </div>
        <div className="relative max-w-md">
          <p className="font-display text-sm font-700 uppercase tracking-[0.2em] text-sky">
            Admin dashboard
          </p>
          <h2 className="display-section mt-3 text-5xl">
            Manage the tour, from schedule to paddles.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/70">
            Publish events, update participating brands, read enquiries and
            keep the public website up to date-no code required.
          </p>
        </div>
        <p className="relative text-xs text-white/40">
          European Pickleball Demo Tour - Always try before making a decision.
        </p>
      </section>

      <section className="flex flex-col items-center justify-center px-5 py-12">
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>
        <LoginForm />
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 text-sm font-600 text-muted transition-colors hover:text-brand"
        >
          <ArrowLeft size={16} />
          Back to website
        </Link>
      </section>
    </main>
  );
}
