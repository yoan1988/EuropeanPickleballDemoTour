import { getBrands, getEvents, getSettings } from "@/lib/data";
import { getI18n } from "@/lib/i18n";
import { formatEventDate } from "@/lib/format";
import type { LanguageRow } from "@/lib/i18n-shared";
import type { RegionRow } from "@/lib/regions";
import type { Messages } from "@/lib/i18n-shared";
import type { SiteSettings } from "@/lib/types";

export interface LabStep {
  number: string;
  title: string;
  text: string;
  image: string;
  alt: string;
}

export interface LabFaqItem {
  question: string;
  answer: string;
}

export interface LabBrandItem {
  id: string;
  name: string;
  logo: string | null;
  slug: string | null;
}

export interface LabDestination {
  title: string;
  logo: string;
  zoomClass: string;
}

export interface LabEvent {
  id: string;
  title: string;
  dateLabel: string;
  city: string;
  country: string;
  venue: string | null;
  category: "TOURNAMENT" | "CLUB_DEMO";
  categoryLabel: string;
  status: string;
  description: string | null;
  image: string;
  brands: { name: string; logo: string | null }[];
}

export interface LabData {
  i18n: { languages: LanguageRow[]; regions: RegionRow[]; messages: Messages };
  settings: SiteSettings;
  regions: string[];
  hero: {
    template: string;
    subtitle: string;
    ctaEvent: string;
    ctaBrands: string;
    freeForPlayers: string;
    test: string;
    power: string;
    pop: string;
    spin: string;
    control: string;
  };
  nav: { home: string; concept: string; players: string; brands: string; schedule: string; contact: string; findEvent: string };
  concept: { eyebrow: string; title: string; swipe: string };
  steps: LabStep[];
  players: {
    eyebrow: string;
    title: string;
    text: string;
    cta: string;
    benefits: string[];
  };
  brands: {
    eyebrow: string;
    title: string;
    browse: string;
    yourBrand: string;
    tourTitle: string;
    disclaimer: string;
    empty: string;
    items: LabBrandItem[];
    destinations: LabDestination[];
  };
  schedule: {
    eyebrow: string;
    title: string;
    text: string;
    empty: string;
    allEvents: string;
    tournaments: string;
    clubDemos: string;
    events: LabEvent[];
  };
  brandSection: {
    eyebrow: string;
    title: string;
    text: string;
    cardTitle1: string;
    cardTitle2: string;
    cardText: string;
    services: string[];
    cta: string;
  };
  clubs: {
    eyebrow: string;
    title: string;
    text: string;
    items: string[];
    cta: string;
  };
  faq: {
    eyebrow: string;
    title: string;
    items: LabFaqItem[];
    showLabel: string;
    hideLabel: string;
  };
  contact: { eyebrow: string; title: string };
  footer: {
    description: string;
    copyright: string;
    privacy: string;
    cookies: string;
    brandLogin: string;
  };
}

export async function getLabData(): Promise<LabData> {
  const locale = "en";
  const [{ t, languages, regions, messages }, settings, brands, events] = await Promise.all([
    getI18n(locale),
    getSettings(locale),
    getBrands({ locale }),
    getEvents(locale),
  ]);

  const steps: LabStep[] = [1, 2, 3, 4].map((index) => ({
    number: `0${index}`,
    title: t(`home.step.${index}.title`),
    text: t(`home.step.${index}.text`),
    image: [
      "/images/pickleball-demo-tour-exchange.webp",
      "/images/pickleball-demo-tour-find-us.webp",
      "/images/find-your-pickleball-paddle.webp",
      "/images/pickleball-demo-tour-discount-code-smartphone.webp",
    ][index - 1],
    alt: t(`home.step.${index}.alt`),
  }));

  const destinations: LabDestination[] = [
    { title: t("home.destination.ppa"), logo: "/images/ppa-tour-logo.webp", zoomClass: "scale-[1.1025]" },
    { title: t("home.destination.app"), logo: "/images/app-tour-logo.webp", zoomClass: "scale-[1.155]" },
    { title: t("home.destination.epf"), logo: "/images/european-pickleball-federation-logo.webp", zoomClass: "scale-[1.155]" },
    { title: t("home.destination.mlp"), logo: "/images/major-league-pickleball-logo.webp", zoomClass: "scale-[1.155]" },
    { title: t("home.destination.england"), logo: "/images/pickleball-england-logo.webp", zoomClass: "scale-[1.155]" },
    { title: t("home.destination.usa"), logo: "/images/usa-pickleball-logo.webp", zoomClass: "scale-[1.155]" },
    { title: t("home.destination.cnpl"), logo: "/images/cnpl-logo.webp", zoomClass: "scale-[1.155]" },
    { title: t("home.destination.npl"), logo: "/images/npl-australia-logo.webp", zoomClass: "scale-[1.155]" },
  ];

  return {
    i18n: { languages, regions, messages },
    settings,
    regions: regions.map((region) => t(`region.${region.code}`)),
    hero: {
      template: settings.heroTitle,
      subtitle: settings.heroSubtitle,
      ctaEvent: t("home.hero.ctaEvent"),
      ctaBrands: t("home.hero.ctaBrands"),
      freeForPlayers: t("common.freeForPlayers"),
      test: t("hero.test"),
      power: t("hero.power"),
      pop: t("hero.pop"),
      spin: t("hero.spin"),
      control: t("hero.control"),
    },
    nav: {
      home: t("nav.home"),
      concept: t("nav.concept"),
      players: t("nav.players"),
      brands: t("nav.brands"),
      schedule: t("nav.schedule"),
      contact: t("nav.contact"),
      findEvent: t("nav.findEvent"),
    },
    concept: {
      eyebrow: t("home.concept.eyebrow"),
      title: t("home.concept.title"),
      swipe: t("home.concept.swipe"),
    },
    steps,
    players: {
      eyebrow: t("home.players.eyebrow"),
      title: t("home.players.title"),
      text: t("home.players.text"),
      cta: t("home.players.cta"),
      benefits: [1, 2, 3, 4].map((index) => t(`home.players.benefit${index}`)),
    },
    brands: {
      eyebrow: t("home.brands.eyebrow"),
      title: t("home.brands.title"),
      browse: t("home.brands.browse"),
      yourBrand: t("home.brands.yourBrand"),
      tourTitle: t("home.brands.tourTitle"),
      disclaimer: t("home.brands.disclaimer"),
      empty: t("home.brands.empty"),
      items: brands.map((brand) => ({
        id: brand.id,
        name: brand.name,
        logo: brand.logo_url,
        slug: brand.slug ?? null,
      })),
      destinations,
    },
    schedule: {
      eyebrow: t("home.schedule.eyebrow"),
      title: t("home.schedule.title"),
      text: t("home.schedule.text"),
      empty: t("home.schedule.empty"),
      allEvents: t("schedule.allEvents"),
      tournaments: t("schedule.tournaments"),
      clubDemos: t("schedule.clubDemos"),
      events: events.map((event) => ({
        id: event.id,
        title: event.title,
        dateLabel: formatEventDate(event.start_date, event.end_date, "en-GB"),
        city: event.city,
        country: event.country,
        venue: event.venue,
        category: event.category,
        categoryLabel: t(`category.${event.category.toLowerCase()}`),
        status: event.status,
        description: event.description,
        image: event.image_url || "/images/event-placeholder.svg",
        brands: event.brands.map((brand) => ({ name: brand.name, logo: brand.logo_url })),
      })),
    },
    brandSection: {
      eyebrow: t("home.brandsSection.eyebrow"),
      title: t("home.brandsSection.title"),
      text: t("home.brandsSection.text"),
      cardTitle1: t("home.brandsSection.cardTitle1"),
      cardTitle2: t("home.brandsSection.cardTitle2"),
      cardText: t("home.brandsSection.cardText"),
      services: [1, 2, 3, 4].map((index) => t(`home.brandsSection.service${index}`)),
      cta: t("home.brandsSection.cta"),
    },
    clubs: {
      eyebrow: t("home.clubs.eyebrow"),
      title: t("home.clubs.title"),
      text: t("home.clubs.text"),
      items: [1, 2, 3].map((index) => t(`home.clubs.item${index}`)),
      cta: t("home.clubs.cta"),
    },
    faq: {
      eyebrow: t("faq.eyebrow"),
      title: t("faq.title"),
      items: [1, 2, 3, 4, 5, 6].map((index) => ({
        question: t(`faq.q${index}`),
        answer: t(`faq.a${index}`),
      })),
      showLabel: t("faq.showAnswer"),
      hideLabel: t("faq.hideAnswer"),
    },
    contact: { eyebrow: t("home.contact.eyebrow"), title: t("home.contact.title") },
    footer: {
      description: settings.footerDescription,
      copyright: settings.footerCopyright,
      privacy: t("footer.privacy"),
      cookies: t("footer.cookies"),
      brandLogin: t("footer.brandLogin"),
    },
  };
}
