import { redirect } from "next/navigation";
import { createSupabaseAuthClient } from "./supabase/auth";
import { createAdminClient } from "./supabase/admin";

const DEFAULT_ADMIN_EMAIL = "yoansimons@gmail.com";

export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || DEFAULT_ADMIN_EMAIL)
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return getAdminEmails().includes(email.trim().toLowerCase());
}

export async function getCurrentUser() {
  const supabase = await createSupabaseAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export interface StaffAccount {
  id: string;
  user_id: string;
  email: string;
  regions: string[];
  countries: string[];
  active: boolean;
  created_at?: string;
}

export interface AdminContext {
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
  role: "admin" | "staff";
  staff?: StaffAccount;
}

export async function getCurrentAdminContext(): Promise<AdminContext | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  if (isAdminEmail(user.email)) return { user, role: "admin" };
  const admin = createAdminClient();
  const { data } = await admin
    .from("staff_users")
    .select("id, user_id, email, regions, countries, active, created_at")
    .eq("active", true)
    .or(`user_id.eq.${user.id},email.eq.${(user.email ?? "").toLowerCase()}`)
    .maybeSingle();
  const staff = data as StaffAccount | null;
  if (!staff) return null;
  return { user, role: "staff", staff };
}

export async function requireAdmin() {
  const context = await getCurrentAdminContext();
  if (!context) redirect("/admin/login");
  if (context.role !== "admin") redirect("/admin/enquiries");
  return context.user;
}

export async function requireStaffContext(): Promise<AdminContext> {
  const context = await getCurrentAdminContext();
  if (!context) redirect("/admin/login");
  return context;
}
