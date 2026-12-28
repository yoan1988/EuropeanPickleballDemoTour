import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import BrandLoginForm from "@/components/brand/BrandLoginForm";
import { getCurrentBrandContext } from "@/lib/brand-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Brand portal sign in",
  robots: { index: false, follow: false },
};

export default async function BrandLoginPage() {
  const context = await getCurrentBrandContext();
  if (context) redirect("/brand-portal");

  return (
    <AuthLayout
      eyebrow="Brand portal"
      title="Manage your brand page, paddles and offers."
      description="Submit your brand presentation, demo paddle information and promotional offers. Changes are reviewed by the tour admin before publication, so players always see accurate information."
    >
      <BrandLoginForm />
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 text-sm font-600 text-muted transition-colors hover:text-brand-ink"
      >
        <ArrowLeft size={16} />
        Back to website
      </Link>
      <p className="mt-5 max-w-md text-center text-xs leading-relaxed text-muted">
        Access reserved for registered pickleball brands. Need access? Contact
        the Pickleball Demo Tour team.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted">
        <Link href="/en/privacy" className="underline underline-offset-2 hover:text-brand-ink">
          Privacy Policy
        </Link>
        <Link href="/en/cookies" className="underline underline-offset-2 hover:text-brand-ink">
          Cookie Policy
        </Link>
        <Link href="/en/terms" className="underline underline-offset-2 hover:text-brand-ink">
          Terms &amp; Conditions
        </Link>
        <Link href="/en/accessibility" className="underline underline-offset-2 hover:text-brand-ink">
          Accessibility
        </Link>
      </div>
    </AuthLayout>
  );
}
