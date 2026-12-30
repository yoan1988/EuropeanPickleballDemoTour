import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import BrandForm from "@/components/admin/BrandForm";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin - New brand",
  robots: { index: false, follow: false },
};

export default async function NewBrandPage({
  searchParams,
}: {
  searchParams: Promise<{ enquiry?: string }>;
}) {
  await requireAdmin();
  const { enquiry: enquiryId } = await searchParams;
  let prefill:
    | {
        name: string | null;
        contact_email: string | null;
        website_url: string | null;
        source_enquiry_id: string;
        contact_name: string | null;
        created_at: string | null;
      }
    | null = null;

  if (enquiryId) {
    const supabase = createAdminClient();
    const [{ data: enquiry }, { data: existingBrand }] = await Promise.all([
      supabase
        .from("enquiries")
        .select("id, type, organization, contact_name, email, website, created_at")
        .eq("id", enquiryId)
        .maybeSingle(),
      supabase
        .from("brands")
        .select("id")
        .eq("source_enquiry_id", enquiryId)
        .maybeSingle(),
    ]);
    if (existingBrand && typeof (existingBrand as { id?: string }).id === "string") {
      redirect(`/admin/brands/${(existingBrand as { id: string }).id}`);
    }
    if (enquiry && (enquiry as { type?: string }).type === "brand") {
      const row = enquiry as {
        organization: string | null;
        contact_name: string | null;
        email: string | null;
        website: string | null;
        created_at: string | null;
      };
      prefill = {
        name: row.organization,
        contact_email: row.email,
        website_url: row.website,
        source_enquiry_id: enquiryId,
        contact_name: row.contact_name,
        created_at: row.created_at,
      };
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/brands"
          className="inline-flex items-center gap-1.5 text-sm font-600 text-muted transition-colors hover:text-brand-ink"
        >
          <ArrowLeft size={16} />
          Back to brands
        </Link>
        <h1 className="mt-3 font-display text-4xl font-800 uppercase text-navy">
          New brand
        </h1>
        <p className="mt-2 text-sm text-muted">
          Save the brand profile as a draft, then upload its logo and open portal access when ready.
        </p>
      </div>
      <BrandForm prefill={prefill} />
    </div>
  );
}
