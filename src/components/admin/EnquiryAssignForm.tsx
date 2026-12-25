import { assignEnquiry } from "@/actions/admin-enquiries";
import type { StaffAccount } from "@/lib/auth";

export default function EnquiryAssignForm({
  enquiryId,
  assignedStaffId,
  staffList,
  returnTo,
}: {
  enquiryId: string;
  assignedStaffId?: string | null;
  staffList: StaffAccount[];
  returnTo: "detail" | "enquiries" | "pipeline" | "contacts";
}) {
  const options = staffList.filter(
    (member) => member.active || member.id === assignedStaffId,
  );
  const inputId = `assign-${returnTo}-${enquiryId}`;
  return (
    <form action={assignEnquiry}>
      <input type="hidden" name="id" value={enquiryId} />
      <input type="hidden" name="return" value={returnTo} />
      <label className="admin-label" htmlFor={inputId}>Visible to admin +</label>
      <div className="mt-1 flex items-center gap-1.5">
        <select id={inputId} name="staff_id" defaultValue={assignedStaffId ?? ""} className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-white px-2 text-xs text-navy">
          <option value="">Admin only (no staff member)</option>
          {options.map((member) => (
            <option key={member.id} value={member.id}>
              {member.email}{member.active ? "" : " (inactive)"}
            </option>
          ))}
        </select>
        <button type="submit" className="h-8 shrink-0 rounded-lg bg-navy px-2.5 text-xs font-600 text-white hover:bg-navy-800">
          Save
        </button>
      </div>
    </form>
  );
}
