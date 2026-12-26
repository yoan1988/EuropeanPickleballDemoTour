import { createAdminClient } from "@/lib/supabase/admin";
import type { EventCategory, EventRow } from "@/lib/types";

export type EventProposalStatus = "pending" | "approved" | "rejected";

export interface EventProposalRow {
  id: string;
  staff_id: string;
  title: string;
  category: EventCategory;
  city: string;
  country: string;
  region: string;
  venue: string | null;
  start_date: string;
  end_date: string | null;
  description: string | null;
  external_url: string | null;
  estimated_players: number | null;
  budget_cents: number;
  image_url: string | null;
  status: EventProposalStatus;
  admin_note: string | null;
  reviewed_by_email: string | null;
  reviewed_at: string | null;
  created_event_id: string | null;
  created_at: string;
  updated_at: string;
  staff_email?: string | null;
}

export const PROPOSAL_STATUS_LABELS: Record<EventProposalStatus, string> = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
};

export const PROPOSAL_STATUS_STYLES: Record<EventProposalStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-red-100 text-red-700",
};

export async function getEventProposals(filters?: {
  staffId?: string;
  status?: EventProposalStatus;
}): Promise<EventProposalRow[]> {
  const admin = createAdminClient();
  let query = admin
    .from("event_proposals")
    .select("*")
    .order("created_at", { ascending: false });
  if (filters?.staffId) query = query.eq("staff_id", filters.staffId);
  if (filters?.status) query = query.eq("status", filters.status);
  const [proposalsRes, staffRes] = await Promise.all([
    query,
    admin.from("staff_users").select("id, email"),
  ]);
  if (proposalsRes.error) {
    console.error("Failed to load event proposals:", proposalsRes.error.message);
    return [];
  }
  const staffEmails = new Map(
    ((staffRes.data ?? []) as { id: string; email: string }[]).map((row) => [row.id, row.email]),
  );
  return ((proposalsRes.data ?? []) as EventProposalRow[]).map((row) => ({
    ...row,
    staff_email: staffEmails.get(row.staff_id) ?? null,
  }));
}

export async function getEventProposal(id: string): Promise<EventProposalRow | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("event_proposals")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  const proposal = data as EventProposalRow;
  const { data: staff } = await admin
    .from("staff_users")
    .select("email")
    .eq("id", proposal.staff_id)
    .maybeSingle();
  return {
    ...proposal,
    staff_email: (staff as { email?: string } | null)?.email ?? null,
  };
}

export async function getStaffAssignedEvents(staffId: string): Promise<EventRow[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("events")
    .select("*")
    .eq("manager_staff_id", staffId)
    .order("start_date", { ascending: false });
  if (error) {
    console.error("Failed to load staff assigned events:", error.message);
    return [];
  }
  return (data ?? []) as EventRow[];
}

export async function getPendingEventProposalCount(): Promise<number> {
  const admin = createAdminClient();
  const { count, error } = await admin
    .from("event_proposals")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  if (error) {
    console.error("Failed to count pending event proposals:", error.message);
    return 0;
  }
  return count ?? 0;
}
