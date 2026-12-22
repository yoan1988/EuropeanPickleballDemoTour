"use client";

import { useActionState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Save } from "lucide-react";
import { saveSettings } from "@/actions/admin-settings";
import type { SettingsFormState, SiteSettings } from "@/lib/types";

const initialState: SettingsFormState = {};

function FieldError({
  errors,
  name,
}: {
  errors?: Record<string, string>;
  name: string;
}) {
  if (!errors?.[name]) return null;
  return <p className="field-error">{errors[name]}</p>;
}

export default function SettingsForm({
  settings,
  emailConfigured,
}: {
  settings: SiteSettings;
  emailConfigured: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    saveSettings,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-6">
      {state.success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-500 text-emerald-800"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {state.message ?? "Settings saved."}
        </div>
      )}
      {state.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-500 text-red-700"
        >
          {state.error}
        </div>
      )}

      {!emailConfigured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p>
            <strong>Email notifications are not active yet.</strong> Enquiries
            are saved in the admin inbox. To also receive an email for each new
            enquiry, add a <code className="font-mono text-xs">RESEND_API_KEY</code>{" "}
            environment variable in Vercel and set a notification email below.
          </p>
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Contact details
        </h2>
        <p className="mt-1 text-sm text-muted">
          Used for WhatsApp buttons, footer and email notifications. Leave a
          field empty to display a clearly marked placeholder on the website.
        </p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="admin-label" htmlFor="settings-whatsapp">
              WhatsApp number
            </label>
            <input
              id="settings-whatsapp"
              name="whatsappNumber"
              type="text"
              defaultValue={settings.whatsappNumber}
              className="admin-input"
              placeholder="+33 6 12 34 56 78 (placeholder)"
            />
            <p className="mt-1.5 text-xs text-muted">
              Include the country code. Buttons become clickable WhatsApp links
              once set.
            </p>
            <FieldError errors={state.fieldErrors} name="whatsappNumber" />
          </div>
          <div>
            <label className="admin-label" htmlFor="settings-contact-email">
              Contact email
            </label>
            <input
              id="settings-contact-email"
              name="contactEmail"
              type="email"
              defaultValue={settings.contactEmail}
              className="admin-input"
              placeholder="contact@example.com (placeholder)"
            />
            <FieldError errors={state.fieldErrors} name="contactEmail" />
          </div>
          <div>
            <label className="admin-label" htmlFor="settings-notification-email">
              Notification email
            </label>
            <input
              id="settings-notification-email"
              name="notificationEmail"
              type="email"
              defaultValue={settings.notificationEmail}
              className="admin-input"
              placeholder="Where to send enquiry notifications"
            />
            <p className="mt-1.5 text-xs text-muted">
              If empty, notifications (once enabled) go to the contact email.
            </p>
            <FieldError errors={state.fieldErrors} name="notificationEmail" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Instagram profiles
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="admin-label" htmlFor="settings-ig-personal">
              Personal Instagram URL
            </label>
            <input
              id="settings-ig-personal"
              name="instagramPersonalUrl"
              type="url"
              defaultValue={settings.instagramPersonalUrl}
              className="admin-input"
            />
            <FieldError errors={state.fieldErrors} name="instagramPersonalUrl" />
          </div>
          <div>
            <label className="admin-label" htmlFor="settings-ig-tour">
              Tour Instagram URL
            </label>
            <input
              id="settings-ig-tour"
              name="instagramTourUrl"
              type="url"
              defaultValue={settings.instagramTourUrl}
              className="admin-input"
            />
            <FieldError errors={state.fieldErrors} name="instagramTourUrl" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-xl font-800 uppercase text-navy">
          Website text
        </h2>
        <p className="mt-1 text-sm text-muted">
          Update key messages on the public landing page and footer.
        </p>
        <div className="mt-5 grid gap-5">
          <div>
            <label className="admin-label" htmlFor="settings-hero-title">
              Hero headline
            </label>
            <input
              id="settings-hero-title"
              name="heroTitle"
              type="text"
              defaultValue={settings.heroTitle}
              className="admin-input"
              maxLength={120}
            />
            <FieldError errors={state.fieldErrors} name="heroTitle" />
          </div>
          <div>
            <label className="admin-label" htmlFor="settings-hero-subtitle">
              Hero supporting text
            </label>
            <textarea
              id="settings-hero-subtitle"
              name="heroSubtitle"
              rows={3}
              defaultValue={settings.heroSubtitle}
              className="admin-input"
              maxLength={500}
            />
            <FieldError errors={state.fieldErrors} name="heroSubtitle" />
          </div>
          <div>
            <label className="admin-label" htmlFor="settings-footer-description">
              Footer description
            </label>
            <input
              id="settings-footer-description"
              name="footerDescription"
              type="text"
              defaultValue={settings.footerDescription}
              className="admin-input"
              maxLength={300}
            />
            <FieldError errors={state.fieldErrors} name="footerDescription" />
          </div>
          <div>
            <label className="admin-label" htmlFor="settings-footer-copyright">
              Footer copyright
            </label>
            <input
              id="settings-footer-copyright"
              name="footerCopyright"
              type="text"
              defaultValue={settings.footerCopyright}
              className="admin-input"
              maxLength={200}
            />
            <FieldError errors={state.fieldErrors} name="footerCopyright" />
          </div>
        </div>
      </section>

      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <Save size={18} />
        )}
        {pending ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
