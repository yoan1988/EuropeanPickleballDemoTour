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
  variant: "studio" | "cinema" | "kinetic" | "swiss";
  emptyText: string;
}) {
  const dark = variant === "cinema";
  const tile =
    variant === "cinema"
      ? "border border-white/10 bg-white/[0.035]"
      : variant === "kinetic"
        ? "border border-[#0b1b38]/10 bg-white"
        : variant === "swiss"
          ? "border border-[#0a0a0a]/15 bg-white"
          : "border border-[#0a1a2f]/10 bg-white";
  const logoClass = variant === "cinema" ? "h-9 w-auto max-w-[120px] object-contain brightness-0 invert opacity-75" : "h-9 w-auto max-w-[120px] object-contain opacity-80 grayscale transition duration-300 group-hover:opacity-100 group-hover:grayscale-0";
  return (
    <div>
      {brands.length === 0 ? (
        <div className={`mt-10 rounded-[1.5rem] border p-8 text-center text-sm ${dark ? "border-white/10 bg-white/[0.03] text-white/50" : "border-[#0a1a2f]/10 bg-white text-[#0a1a2f]/55"}`}>{emptyText}</div>
      ) : (
        <div className="lab-marquee-wrap mt-10 overflow-hidden">
          <div className="lab-marquee-track flex w-max gap-3">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex gap-3 pr-3" aria-hidden={copy === 1 ? "true" : undefined}>
                {brands.map((brand) => (
                  <div key={`${copy}-${brand.id}`} className={`group flex h-24 min-w-[172px] items-center justify-center rounded-[1.35rem] px-7 ${tile}`}>
                    {brand.logo ? <Image src={brand.logo} alt={brand.name} width={150} height={56} className={logoClass} /> : <span className={`font-display text-sm font-700 uppercase tracking-[0.08em] ${dark ? "text-white/80" : "text-[#0a1a2f]"}`}>{brand.name}</span>}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="lab-marquee-wrap mt-8 overflow-hidden">
        <div className="lab-marquee-track flex w-max gap-10" style={{ animationDirection: "reverse", animationDuration: "58s" }}>
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-start gap-10 pr-10" aria-hidden={copy === 1 ? "true" : undefined}>
              {destinations.map((item) => (
                <div key={`${copy}-${item.title}`} className="flex w-[150px] shrink-0 items-center gap-3">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full ${dark ? "border border-white/12 bg-white/[0.04]" : "border border-[#0a1a2f]/10 bg-white"}`}>
                    <Image src={item.logo} alt={item.title} width={96} height={96} unoptimized className={`h-full w-full rounded-full object-cover ${item.zoomClass} ${dark ? "brightness-0 invert opacity-65" : "opacity-80"}`} />
                  </span>
                  <span className={`font-display text-[0.66rem] font-700 uppercase leading-tight tracking-[0.08em] ${dark ? "text-white/55" : "text-[#0a1a2f]/55"}`}>{item.title}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LabFooter({ data, variant }: { data: LabData; variant: "studio" | "cinema" | "kinetic" | "swiss" }) {
  const dark = variant === "cinema" || variant === "swiss";
  const wrap =
    variant === "cinema"
      ? "border-t border-white/10 bg-[#050d18] text-white"
      : variant === "swiss"
        ? "border-t-2 border-[#0a0a0a] bg-[#0a0a0a] text-white"
        : variant === "kinetic"
          ? "border-t border-[#0b1b38]/10 bg-white text-[#0b1b38]"
          : "border-t border-[#0a1a2f]/10 bg-[#f4f7fb] text-[#0a1a2f]";
  const muted = dark ? "text-white/45" : "text-[#0a1a2f]/50";
  return (
    <footer className={wrap}>
      <div className="mx-auto w-full max-w-[1320px] px-5 py-14 sm:px-8 sm:py-16">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-6">
            <Logo variant={dark ? "light" : "dark"} alt="Pickleball Demo Tour" />
            <p className={`mt-5 max-w-sm text-sm leading-relaxed ${muted}`}>{data.footer.description}</p>
          </div>
          <div className="md:col-span-2">
            <nav className="flex flex-col gap-2.5 text-sm">
              <a href="#home" className="hover:opacity-60">{data.nav.home}</a>
              <a href="#concept" className="hover:opacity-60">{data.nav.concept}</a>
              <a href="#schedule" className="hover:opacity-60">{data.nav.schedule}</a>
              <a href="#brands" className="hover:opacity-60">{data.nav.brands}</a>
              <a href="#contact" className="hover:opacity-60">{data.nav.contact}</a>
            </nav>
          </div>
          <div className="md:col-span-4">
            <div className="flex flex-col gap-2.5 text-sm">
              <Link href="/brand-portal/login" className="hover:opacity-60">{data.footer.brandLogin}</Link>
              <Link href="/en/privacy" className="hover:opacity-60">{data.footer.privacy}</Link>
              <Link href="/en/cookies" className="hover:opacity-60">{data.footer.cookies}</Link>
              <Link href="/en/career" className="hover:opacity-60">Career</Link>
            </div>
            <p className={`mt-6 text-xs ${muted}`}>{data.footer.copyright}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
