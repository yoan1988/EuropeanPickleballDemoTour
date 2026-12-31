"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

export interface QuickJumpPage {
  label: string;
  href: string;
  group?: string;
}

export default function AdminQuickJump({ pages }: { pages: QuickJumpPage[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuery("");
        setOpen(true);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open]);

  const normalized = query.trim().toLowerCase();
  const filtered = normalized
    ? pages.filter(
        (page) =>
          page.label.toLowerCase().includes(normalized) ||
          (page.group ?? "").toLowerCase().includes(normalized) ||
          page.href.toLowerCase().includes(normalized),
      )
    : pages;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setQuery("");
          setOpen(true);
        }}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-2 text-left text-xs text-muted transition-colors hover:border-brand/40 hover:text-navy"
      >
        <span className="inline-flex items-center gap-2">
          <Search size={14} /> Quick jump
        </span>
        <kbd className="rounded bg-ice px-1.5 py-0.5 font-mono text-[0.65rem] text-navy">⌘K</kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center bg-navy/45 px-4 pt-20" role="dialog" aria-modal="true" aria-label="Quick jump">
          <button type="button" aria-label="Close quick jump" onClick={() => setOpen(false)} className="absolute inset-0 h-full w-full cursor-default" />
          <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-white shadow-card">
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              <Search size={17} className="shrink-0 text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && filtered[0]) {
                    router.push(filtered[0].href);
                    setOpen(false);
                  }
                }}
                placeholder="Jump to a page, e.g. Team, invoices, translations…"
                aria-label="Quick jump search"
                className="min-w-0 flex-1 bg-transparent text-sm text-navy outline-none placeholder:text-muted"
              />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close quick jump" className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-ice hover:text-navy">
                <X size={16} />
              </button>
            </div>
            <div className="max-h-[55vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-muted">No admin page matches.</p>
              ) : (
                filtered.map((page) => (
                  <button
                    key={page.href}
                    type="button"
                    onClick={() => {
                      router.push(page.href);
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-navy hover:bg-ice"
                  >
                    <span className="font-600">{page.label}</span>
                    <span className="text-xs text-muted">{page.group ?? page.href}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
