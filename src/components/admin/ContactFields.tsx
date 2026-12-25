import type { RegionRow } from "@/lib/regions";

export interface ContactFieldValues {
  type?: string;
  contact_name?: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  wechat?: string | null;
  zalo?: string | null;
  organization?: string | null;
  role_title?: string | null;
  region?: string | null;
  country?: string | null;
  city?: string | null;
  website?: string | null;
  instagram?: string | null;
  tiktok?: string | null;
  preferred_dates?: string | null;
  estimated_participants?: number | null;
  message?: string | null;
}

export default function ContactFields({
  variant,
  idPrefix,
  values = {},
  regions,
  countryOptions,
  typeValue,
  onTypeChange,
  includeStatusSlot,
}: {
  variant: "add" | "email" | "edit";
  idPrefix: string;
  values?: ContactFieldValues;
  regions: RegionRow[];
  countryOptions: string[];
  typeValue?: string;
  onTypeChange?: (value: string) => void;
  includeStatusSlot?: React.ReactNode;
}) {
  const type = typeValue ?? values.type ?? "brand";
  const showExtended = variant !== "email";
  const prefix = idPrefix;

  return (
    <>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-type`}>Type *</label>
        <select
          id={`${prefix}-type`}
          name="type"
          {...(typeValue !== undefined
            ? { value: typeValue, onChange: (event: React.ChangeEvent<HTMLSelectElement>) => onTypeChange?.(event.target.value) }
            : { defaultValue: values.type ?? "brand" })}
          className="admin-input"
        >
          <option value="brand">Brand</option>
          <option value="club">Club &amp; organizer</option>
          <option value="player">Player</option>
          <option value="other">Other</option>
        </select>
      </div>
      {includeStatusSlot}
      <div>
        <label className="admin-label" htmlFor={`${prefix}-name`}>Contact name *</label>
        <input id={`${prefix}-name`} name="contact_name" required defaultValue={values.contact_name ?? ""} className="admin-input" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-email`}>Email *</label>
        <input id={`${prefix}-email`} name="email" type="email" required defaultValue={values.email ?? ""} className="admin-input" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-phone`}>Phone</label>
        <input id={`${prefix}-phone`} name="phone" type="tel" maxLength={50} defaultValue={values.phone ?? ""} className="admin-input" placeholder="+33 6 12 34 56 78" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-whatsapp`}>WhatsApp</label>
        <input id={`${prefix}-whatsapp`} name="whatsapp" type="tel" maxLength={50} defaultValue={values.whatsapp ?? ""} className="admin-input" placeholder="+33 6 12 34 56 78 (with country code)" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-wechat`}>WeChat</label>
        <input id={`${prefix}-wechat`} name="wechat" maxLength={100} defaultValue={values.wechat ?? ""} className="admin-input" placeholder="WeChat ID" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-zalo`}>Zalo</label>
        <input id={`${prefix}-zalo`} name="zalo" maxLength={100} defaultValue={values.zalo ?? ""} className="admin-input" placeholder="Zalo phone or ID" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-org`}>Organization</label>
        <input id={`${prefix}-org`} name="organization" defaultValue={values.organization ?? ""} className="admin-input" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-role`}>Role / position</label>
        <input id={`${prefix}-role`} name="role_title" maxLength={160} defaultValue={values.role_title ?? ""} className="admin-input" placeholder="e.g. Marketing manager, Club president" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-region`}>Region / continent (optional)</label>
        <select id={`${prefix}-region`} name="region" defaultValue={values.region ?? ""} className="admin-input">
          <option value="">Not specified</option>
          {regions.map((region) => (
            <option key={region.code} value={region.code}>{region.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-country`}>Country (optional)</label>
        <input
          id={`${prefix}-country`}
          name="country"
          list={`${prefix}-country-options`}
          defaultValue={values.country ?? ""}
          className="admin-input"
          placeholder="Leave blank if unknown"
        />
        <datalist id={`${prefix}-country-options`}>
          {countryOptions.map((country) => <option key={country} value={country} />)}
        </datalist>
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-city`}>City</label>
        <input id={`${prefix}-city`} name="city" defaultValue={values.city ?? ""} className="admin-input" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-website`}>Website</label>
        <input id={`${prefix}-website`} name="website" defaultValue={values.website ?? ""} className="admin-input" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-instagram`}>Instagram</label>
        <input id={`${prefix}-instagram`} name="instagram" defaultValue={values.instagram ?? ""} className="admin-input" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${prefix}-tiktok`}>TikTok</label>
        <input id={`${prefix}-tiktok`} name="tiktok" defaultValue={values.tiktok ?? ""} className="admin-input" />
      </div>
      {showExtended && (
        <>
          <div>
            <label className="admin-label" htmlFor={`${prefix}-dates`}>Preferred dates</label>
            <input id={`${prefix}-dates`} name="preferred_dates" defaultValue={values.preferred_dates ?? ""} className="admin-input" />
          </div>
          {type === "club" && (
            <div>
              <label className="admin-label" htmlFor={`${prefix}-participants`}>Estimated participants (club)</label>
              <input
                id={`${prefix}-participants`}
                name="estimated_participants"
                type="number"
                min={10}
                max={100}
                step={10}
                defaultValue={values.estimated_participants ?? ""}
                className="admin-input"
                placeholder="10–100 (100 = 100+)"
              />
            </div>
          )}
          <div className="sm:col-span-2">
            <label className="admin-label" htmlFor={`${prefix}-message`}>Message</label>
            <textarea id={`${prefix}-message`} name="message" rows={5} defaultValue={values.message ?? ""} className="admin-input" />
          </div>
        </>
      )}
    </>
  );
}
