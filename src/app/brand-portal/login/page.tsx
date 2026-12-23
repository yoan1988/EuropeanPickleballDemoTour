import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Logo from "@/components/Logo";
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
    <main className="flex min-h-screen flex-col items-center justify-center bg-ice px-5 py-12">
      <Link href="/" className="mb-8">
        <Logo />
      </Link>
      <BrandLoginForm />
      <p className="mt-6 max-w-md text-center text-xs leading-relaxed text-muted">
        Access reserved for registered pickleball brands. Need access? Contact
        the European Pickleball Demo Tour team.
      </p>
    </main>
  );
}
