"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RotateCcw } from "lucide-react";

export interface AdminFilterField {
  name: string;
  label: string;
  type: "select" | "search" | "chips" | "date";
  value?: string;
  values?: string[];
  multiple?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  wide?: boolean;
}

function SearchField({
  field,
  onUpdate,
}: {
  field: AdminFilterField;
  onUpdate: (name: string, value: string) => void;
}) {
  const [value, setValue] = useState(field.value ?? "");
  const lastSent = useRef(field.value ?? "");
  useEffect(() => {
    if ((field.value ?? "") !== lastSent.current) {
      lastSent.current = field.value ?? "";
      setValue(field.value ?? "");
    }
  }, [field.value]);
  useEffect(() => {
    if (value === lastSent.current) return;
    const timer = window.setTimeout(() => {
      lastSent.current = value;
      onUpdate(field.name, value);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [value, field.name, onUpdate]);
  return (
    <div className={field.wide ? "sm:col-span-2 xl:col-span-4" : ""}>
      <label className="admin-label" htmlFor={`filter-${field.name}`}>{field.label}</label>
      <input
        id={`filter-${field.name}`}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={field.placeholder}
        className="admin-input"
        autoComplete="off"
      />
    </div>
  );
}

export default function AdminFilters({
  fields,
  resetHref,
}: {
  fields: AdminFilterField[];
  resetHref?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const update = (name: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(name, value);
    else params.delete(name);
    params.delete("page");
    const query = params.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
  };

  const toggleMulti = (name: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    if (!value) {
      params.delete(name);
    } else {
      const current = params.getAll(name).filter(Boolean);
      params.delete(name);
      const next = current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value];
      for (const item of next) params.append(name, item);
    }
    const query = params.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
  };

  const reset = () => router.replace(resetHref ?? pathname, { scroll: false });

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {fields.map((field) => {
          if (field.type === "search") {
            return <SearchField key={field.name} field={field} onUpdate={update} />;
          }
          if (field.type === "date") {
            return (
              <div key={field.name} className={field.wide ? "sm:col-span-2 xl:col-span-4" : ""}>
                <label className="admin-label" htmlFor={`filter-${field.name}`}>{field.label}</label>
                <input
                  id={`filter-${field.name}`}
                  type="date"
                  value={field.value ?? ""}
                  onChange={(event) => update(field.name, event.target.value)}
                  className="admin-input"
                />
              </div>
            );
          }
          if (field.type === "chips") {
            const selected = field.multiple
              ? field.values ?? []
              : field.value
                ? [field.value]
                : [];
            return (
              <div key={field.name} className="sm:col-span-2 xl:col-span-4">
                <span className="admin-label">{field.label}</span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {field.options?.map((option) => {
                    const active = field.multiple
                      ? option.value
                        ? selected.includes(option.value)
                        : selected.length === 0
                      : selected.includes(option.value);
                    return (
                      <button
                        key={option.value || "all"}
                        type="button"
                        onClick={() =>
                          field.multiple
                            ? toggleMulti(field.name, option.value)
                            : update(field.name, active && option.value ? "" : option.value)
                        }
                        aria-pressed={active}
                        className={`rounded-full border px-3 py-1.5 text-xs font-600 transition-colors ${
                          active
                            ? "border-brand bg-brand-ink text-white"
                            : "border-line bg-white text-navy hover:bg-ice"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }
          return (
            <div key={field.name} className={field.wide ? "sm:col-span-2 xl:col-span-4" : ""}>
              <label className="admin-label" htmlFor={`filter-${field.name}`}>{field.label}</label>
              <select
                id={`filter-${field.name}`}
                value={field.value ?? ""}
                onChange={(event) => update(field.name, event.target.value)}
                className="admin-input"
              >
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={reset} className="btn btn-secondary btn-sm">
          <RotateCcw size={14} /> Reset filters
        </button>
        <span className="text-xs text-muted">Filters apply automatically.</span>
      </div>
    </div>
  );
}
