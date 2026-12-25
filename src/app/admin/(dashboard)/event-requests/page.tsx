import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function AdminEventRequestsRedirectPage() {
  redirect("/admin/invoices?tab=selections");
}
