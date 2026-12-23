import Link from "next/link";
import Logo from "@/components/Logo";
import { getI18n, getLocaleFromRequest } from "@/lib/i18n";
import { localePath } from "@/lib/i18n-shared";

export default async function NotFound() {
  const locale = await getLocaleFromRequest();
  const { t } = await getI18n(locale);
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ice px-5 text-center">
      <Logo alt={t("site.name")} />
      <p className="mt-8 font-display text-sm font-700 uppercase tracking-[0.2em] text-brand">
        {t("notFound.eyebrow")}
      </p>
      <h1 className="mt-2 font-display text-4xl font-800 uppercase text-navy sm:text-5xl">
        {t("notFound.title")}
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        {t("notFound.text")}
      </p>
      <Link href={localePath(locale)} className="btn btn-primary mt-6">
        {t("notFound.back")}
      </Link>
    </main>
  );
}
