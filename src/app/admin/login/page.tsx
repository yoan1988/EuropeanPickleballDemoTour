import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import LoginForm from "@/components/admin/LoginForm";
import { getCurrentUser, isAdminEmail } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user && isAdminEmail(user.email)) redirect("/admin");

  return (
    <AuthLayout
      eyebrow="Admin dashboard"
      title="Manage the tour, from schedule to paddles."
      description="Publish events, approve brand content, follow testers and keep the public website up to date - no code required."
    >
      <LoginForm />
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 text-sm font-600 text-muted transition-colors hover:text-brand"
      >
        <ArrowLeft size={16} />
        Back to website
      </Link>
    </AuthLayout>
  );
}
