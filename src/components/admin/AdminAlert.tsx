import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, CircleAlert, Info } from "lucide-react";

export default function AdminAlert({
  tone,
  children,
  className = "",
}: {
  tone: "success" | "error" | "warning" | "info";
  children: ReactNode;
  className?: string;
}) {
  const styles = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    error: "border-red-200 bg-red-50 text-red-700",
    warning: "border-[#EBED00]/60 bg-[#EBED00]/10 text-navy",
    info: "border-brand/20 bg-brand/5 text-navy",
  }[tone];
  const Icon = { success: CheckCircle2, error: CircleAlert, warning: AlertTriangle, info: Info }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-500 leading-relaxed ${styles} ${className}`}>
      <Icon size={17} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function AdminFieldError({
  errors,
  name,
}: {
  errors?: Record<string, string>;
  name: string;
}) {
  if (!errors?.[name]) return null;
  return <p className="field-error">{errors[name]}</p>;
}
