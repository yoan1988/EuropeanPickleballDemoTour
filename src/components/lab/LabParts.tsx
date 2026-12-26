import Image from "next/image";
import Link from "next/link";
import Logo from "@/components/Logo";
import type { LabBrandItem, LabData, LabDestination } from "@/lib/lab-data";

export function LabBrandsMarquee({
  brands,
  destinations,
  variant,
  emptyText,
}: {
  brands: LabBrandItem[];
  destinations: LabDestination[];
  variant: "editorial" | "neon" | "cards" | "table";
  emptyText: string;
}) {
  const itemClass =
    variant === "neon"
      ? "flex h-24 min-w-[180px] items-center justify-center rounded-2xl border border-white/12 bg-white/[0.04] px-7 backdrop-blur"
      : variant === "cards"
        ? "flex h-24 min-w-[175px] items-center justify-center rounded-[1.5rem] border-[3px] border-[#161616] bg-white px-6 shadow-[4px_4px_0_#161616]"
        : variant === "table"
          ? "flex h-24 min-w-[180px] items-center justify-center border-2 border-[#0a0a0a] bg-[#f8f8f5] px-6"
          : "flex h-24 min-w-[180px] items-center justify-center rounded-2xl border-2 border-[#101114] bg-[#f7f4ee] px-6";
  const logoClass = variant === "neon" ? "h-10 w-auto max-w-[130px] object-contain brightness-0 invert opacity-85" : variant === "cards" ? "h-10 w-auto max-w-[128px] object-contain" : "h-10 w-auto max-w-[128px] object-contain grayscale transition-all duration-300 group-hover:grayscale-0";

  return (
    <div>
      {brands.length === 0 ? (
        <p className={`mt-8 rounded-2xl border p-6 text-center text-sm ${variant === "neon" ? "border-white/12 text-white/60" : variant === "cards" ? "border-[3px] border-dashed border-[#161616] bg-white text-[#161616]" : "border-2 border-dashed border-current/30"}`}>
          {emptyText}
        </p>
      ) : (
        <div className="lab-marquee-wrap mt-8 overflow-hidden">
          <div className={`lab-marquee-track flex w-max ${variant === "cards" ? "gap-4" : "gap-3"}`}>
            {[0, 1].map((copy) => (
              <div key={copy} className={`flex ${variant === "cards" ? "gap-4 pr-4" : "gap-3 pr-3"}`} aria-hidden={copy === 1 ? "true" : undefined}>
                {brands.map((brand) => (
                  <div key={`${copy}-${brand.id}`} className={`group ${itemClass}`}>
                    {brand.logo ? (
                      <Image src={brand.logo} alt={brand.name} width={160} height={60} className={logoClass} />
                    ) : (
                      <span className={`font-display text-base font-800 uppercase tracking-[0.08em] ${variant === "neon" ? "text-white/85" : "text-[#161616]"}`}>{brand.name}</span>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="lab-marquee-wrap mt-8 overflow-hidden">
        <div className={`lab-marquee-track-reverse flex w-max ${variant === "cards" ? "gap-6" : "gap-10"}`}>
          {[0, 1].map((copy) => (
            <div key={copy} className={`flex items-start ${variant === "cards" ? "gap-6 pr-6" : "gap-10 pr-10"}`} aria-hidden={copy === 1 ? "true" : undefined}>
              {destinations.map((item) => (
                <div key={`${copy}-${item.title}`} className="flex w-[145px] shrink-0 flex-col items-center gap-2.5 sm:w-[170px]">
                  <div className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full sm:h-20 sm:w-20 ${variant === "neon" ? "border border-white/15 bg-white/5" : variant === "cards" ? "border-[3px] border-[#161616] bg-white shadow-[3px_3px_0_#161616]" : variant === "table" ? "border-2 border-[#0a0a0a] bg-white" : "border-2 border-[#101114] bg-white"}`}>
                    <Image src={item.logo} alt={item.title} width={256} height={256} unoptimized className={`h-full w-full rounded-full object-cover ${item.zoomClass} ${variant === "neon" ? "brightness-0 invert opacity-75" : ""}`} />
                  </div>
                  <span className={`text-center font-display text-xs font-700 uppercase leading-tight tracking-[0.06em] ${variant === "neon" ? "text-white/55" : "text-[#161616]/70"}`}>{item.title}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LabFooter({ data, variant }: { data: LabData; variant: "editorial" | "neon" | "cards" | "table" }) {
  const dark = variant === "editorial" || variant === "neon" || variant === "table";
  const wrap =
    variant === "neon"
      ? "border-t border-white/10 bg-[#050b14] text-white"
      : variant === "cards"
        ? "border-t-[3px] border-[#161616] bg-[#ffd447] text-[#161616]"
        : variant === "table"
          ? "border-t-2 border-[#0a0a0a] bg-[#0a0a0a] text-white"
          : "border-t-2 border-[#101114] bg-[#101114] text-[#f7f4ee]";
  const muted = variant === "cards" ? "text-[#161616]/65" : variant === "neon" ? "text-white/50" : "text-[#f7f4ee]/55";
  const links = [
    ["#home", data.nav.home],
    ["#concept", data.nav.concept],
    ["#schedule", data.nav.schedule],
    ["#brands", data.nav.brands],
    ["#contact", data.nav.contact],
  ];
  return (
    <footer className={wrap}>
      <div className="mx-auto w-full max-w-[1320px] px-5 py-12 sm:px-8 lg:px-10">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo variant={dark ? "light" : "dark"} alt={data.settings.heroTitle ? "Pickleball Demo Tour" : "Pickleball Demo Tour"} />
            <p className={`mt-5 max-w-sm text-sm leading-relaxed ${muted}`}>{data.footer.description}</p>
            <p className={`mt-5 text-xs uppercase tracking-[0.16em] ${muted}`}>{data.footer.copyright}</p>
          </div>
          <div className="md:col-span-3">
            <p className={`font-display text-xs font-700 uppercase tracking-[0.2em] ${muted}`}>{data.nav.home}</p>
            <nav className="mt-4 flex flex-col gap-2.5">
              {links.map(([href, label]) => (
                <a key={href} href={href} className="w-fit text-sm font-600 transition-opacity hover:opacity-60">{label}</a>
              ))}
            </nav>
          </div>
          <div className="md:col-span-4">
            <p className={`font-display text-xs font-700 uppercase tracking-[0.2em] ${muted}`}>{data.nav.contact}</p>
            <div className="mt-4 flex flex-col gap-2.5 text-sm font-600">
              <Link href="/brand-portal/login" className="w-fit transition-opacity hover:opacity-60">{data.footer.brandLogin}</Link>
              <Link href="/en/privacy" className="w-fit transition-opacity hover:opacity-60">{data.footer.privacy}</Link>
              <Link href="/en/cookies" className="w-fit transition-opacity hover:opacity-60">{data.footer.cookies}</Link>
              <Link href="/en/career" className="w-fit transition-opacity hover:opacity-60">Career</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
