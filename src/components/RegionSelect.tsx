"use client";

import { useI18n } from "@/components/I18nProvider";

export default function RegionSelect({
  id,
  name = "region",
  label,
  defaultValue = "",
  labelClassName = "field-label",
  inputClassName = "field-input",
  required = false,
}: {
  id: string;
  name?: string;
  label: string;
  defaultValue?: string;
  labelClassName?: string;
  inputClassName?: string;
  required?: boolean;
}) {
  const { regions, t } = useI18n();
  return (
    <div>
      <label className={labelClassName} htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue}
        required={required}
        className={inputClassName}
      >
        <option value="">{t("region.select")}</option>
        {regions.map((region) => (
          <option key={region.code} value={region.code}>
            {t(`region.${region.code}`)}
          </option>
        ))}
      </select>
    </div>
  );
}
