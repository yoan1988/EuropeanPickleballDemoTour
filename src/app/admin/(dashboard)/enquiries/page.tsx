import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  Check,
  ExternalLink,
  Inbox,
  Mail,
  MapPin,
  Trash2,
} from "lucide-react";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import {
  deleteEnquiry,
  updateEnquiryStatus,
} from "@/actions/admin-enquiries";
import { ENQUIRY_TYPE_LABELS, getAdminEnquiries } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import type { EnquiryStatus, EnquiryType } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin — Enquiries",
  robots: { index: false, follow: false },
};

const TYPES: EnquiryType[] = ["brand", "club", "player"];

const statusStyles: Record<EnquiryStatus, string> = {
  new: "bg-brand/10 text-brand",
  read: "bg-amber-100 text-amber-800",
  contacted: "bg-emerald-100 text-emerald-700",
};

function isWebUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const params = await searchParams;
  const activeType = TYPES.includes(params.type as EnquiryType)
    ? (params.type as EnquiryType)
    : "all";
  const enquiries = await getAdminEnquiries();
  const filtered =
    activeType === "all"
      ? enquiries
      : enquiries.filter((enquiry) => enquiry.type === activeType);

  const counts = {
    all: enquiries.length,
    brand: enquiries.filter((item) => item.type === "brand").length,
    club: enquiries.filter((item) => item.type === "club").length,
    player: enquiries.filter((item) => item.type === "player").length,
  };

  const tabs: { value: "all" | EnquiryType; label: string }[] = [
    { value: "all", label: "All" },
    { value: "brand", label: "Brand enquiries" },
    { value: "club", label: "Club & organizers" },
    { value: "player", label: "Players" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-brand">
          Inbox
        </p>
        <h1 className="mt-1 font-display text-4xl font-800 uppercase text-navy">
          Enquiries
        </h1>
        <p className="mt-2 text-sm text-muted">
          Every brand, club and player form submission is saved here.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = activeType === tab.value;
          return (
            <Link
              key={tab.value}
              href={
                tab.value === "all"
                  ? "/admin/enquiries"
                  : `/admin/enquiries?type=${tab.value}`
              }
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-display text-sm font-700 uppercase tracking-[0.06em] transition-colors ${
                active
                  ? "bg-navy text-white"
                  : "bg-white text-navy shadow-soft hover:bg-ice"
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  active ? "bg-white/15 text-white" : "bg-ice text-brand"
                }`}
              >
                {counts[tab.value]}
              </span>
            </Link>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
            <Inbox size={22} />
          </span>
          <h2 className="mt-4 font-display text-2xl font-800 uppercase text-navy">
            No enquiries yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            New messages from the public website forms will appear here
            automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((enquiry) => (
            <article
              key={enquiry.id}
              className={`rounded-2xl border bg-white p-5 shadow-soft sm:p-6 ${
                enquiry.status === "new" ? "border-brand/30" : "border-line"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-ice px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] text-brand">
                      {ENQUIRY_TYPE_LABELS[enquiry.type]}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-display text-xs font-700 uppercase tracking-[0.08em] ${statusStyles[enquiry.status]}`}
                    >
                      {enquiry.status}
                    </span>
                    <span className="text-xs text-muted">
                      {formatDateTime(enquiry.created_at)}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-800 uppercase leading-tight text-navy">
                    {enquiry.contact_name}
                    {enquiry.organization && (
                      <span className="text-navy/55">
                        {" "}
                        · {enquiry.organization}
                      </span>
                    )}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {enquiry.status === "new" && (
                    <form action={updateEnquiryStatus}>
                      <input type="hidden" name="id" value={enquiry.id} />
                      <input type="hidden" name="status" value="read" />
                      <button
                        type="submit"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-xs font-600 text-navy transition-colors hover:bg-ice"
                      >
                        <Check size={14} />
                        Mark as read
                      </button>
                    </form>
                  )}
                  {enquiry.status !== "contacted" && (
                    <form action={updateEnquiryStatus}>
                      <input type="hidden" name="id" value={enquiry.id} />
                      <input type="hidden" name="status" value="contacted" />
                      <button
                        type="submit"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-600 px-3 text-xs font-600 text-white transition-colors hover:bg-emerald-700"
                      >
                        <Check size={14} />
                        Mark as contacted
                      </button>
                    </form>
                  )}
                  {enquiry.status !== "new" && (
                    <form action={updateEnquiryStatus}>
                      <input type="hidden" name="id" value={enquiry.id} />
                      <input type="hidden" name="status" value="new" />
                      <button
                        type="submit"
                        className="inline-flex h-9 items-center rounded-full border border-line px-3 text-xs font-600 text-muted transition-colors hover:bg-ice hover:text-navy"
                      >
                        Mark as new
                      </button>
                    </form>
                  )}
                  <form action={deleteEnquiry}>
                    <input type="hidden" name="id" value={enquiry.id} />
                    <ConfirmSubmitButton
                      message={`Delete the enquiry from ${enquiry.contact_name}? This cannot be undone.`}
                      ariaLabel={`Delete enquiry from ${enquiry.contact_name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-red-200 text-red-600 transition-colors hover:bg-red-50"
                    >
                      <Trash2 size={15} />
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </div>

              <div className="mt-4 grid gap-2 rounded-xl bg-ice p-4 text-sm sm:grid-cols-2">
                <p className="flex items-center gap-2 text-navy">
                  <Mail size={15} className="shrink-0 text-brand" />
                  <a
                    href={`mailto:${enquiry.email}`}
                    className="font-600 underline underline-offset-2"
                  >
                    {enquiry.email}
                  </a>
                </p>
                {enquiry.organization && (
                  <p className="flex items-center gap-2 text-navy">
                    <Building2 size={15} className="shrink-0 text-brand" />
                    {enquiry.organization}
                  </p>
                )}
                {(enquiry.city || enquiry.country) && (
                  <p className="flex items-center gap-2 text-navy">
                    <MapPin size={15} className="shrink-0 text-brand" />
                    {[enquiry.city, enquiry.country]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                )}
                {enquiry.website && (
                  <p className="flex items-center gap-2 text-navy">
                    <ExternalLink size={15} className="shrink-0 text-brand" />
                    {isWebUrl(enquiry.website) ? (
                      <a
                        href={enquiry.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate font-600 underline underline-offset-2"
                      >
                        {enquiry.website}
                      </a>
                    ) : (
                      <span className="truncate font-600">{enquiry.website}</span>
                    )}
                  </p>
                )}
                {enquiry.instagram && (
                  <p className="flex items-center gap-2 text-navy">
                    <span className="shrink-0 font-700 text-brand">IG</span>
                    {enquiry.instagram}
                  </p>
                )}
                {enquiry.preferred_dates && (
                  <p className="flex items-center gap-2 text-navy">
                    <span className="shrink-0 font-700 text-brand">Dates</span>
                    {enquiry.preferred_dates}
                  </p>
                )}
              </div>

              <div className="mt-4">
                <p className="text-[0.68rem] font-700 uppercase tracking-[0.14em] text-muted">
                  Message
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-[0.96rem] leading-relaxed text-navy">
                  {enquiry.message}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
