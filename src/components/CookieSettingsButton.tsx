"use client";

export default function CookieSettingsButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("pdt:open-cookie-settings"))}
      className="transition-colors hover:text-brand"
    >
      {label}
    </button>
  );
}
