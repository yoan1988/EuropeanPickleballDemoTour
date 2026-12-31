import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function AdminNetworkRedirectPage() {
  redirect("/admin/team?tab=recruiting");
}
