import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminTestersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  query.set("tab", "tester");
  for (const [key, value] of Object.entries(params)) {
    if (key === "tab" || value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) if (item) query.append(key, item);
    } else if (value) {
      query.set(key, value);
    }
  }
  redirect(`/admin/contacts?${query.toString()}`);
}
