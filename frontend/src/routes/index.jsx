import { Link } from "@/lib/router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, BadgeCheck, BedDouble, Building, Building2, CalendarCheck, GraduationCap, Home, IndianRupee, KeyRound, Languages, Search, ShieldCheck, Tent } from "lucide-react";
const hero = { url: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1800&auto=format&fit=crop" };
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { PropertyCard } from "@/components/site/PropertyCard";
import { SearchPanel } from "@/components/site/SearchPanel";
import { EmptyState } from "@/components/site/PageHeader";
import { FAQS } from "@/lib/content";
import { inr } from "@/lib/catalog";
import { couponsQuery, homeQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";
export default HomePage;
const CATEGORY_TILES = [
  { key: "hotel", icon: Building2, search: { stay: "short", category: "hotel,resort" }, note: "By the night" },
  { key: "homestay", icon: Home, search: { stay: "short", category: "homestay,guest_house,villa" }, note: "Hosted stays" },
  { key: "pg", icon: BedDouble, search: { stay: "long", category: "pg" }, note: "Meals and housekeeping" },
  { key: "room", icon: KeyRound, search: { stay: "long", category: "room,shared_room" }, note: "Single or shared" },
  { key: "flat", icon: Building, search: { stay: "long", category: "flat,house" }, note: "By the month" },
  { key: "hostel", icon: Tent, search: { category: "hostel" }, note: "Beds and dorms" },
];
const COLLECTIONS = [
  { key: "verified", filter: (p) => p.is_verified, search: { verified: true } },
  { key: "featured", filter: (p) => p.is_featured, search: {} },
  { key: "budget", filter: (p) => p.suited_for.includes("budget"), search: { suited: "budget" } },
  { key: "luxury", filter: (p) => p.suited_for.includes("luxury"), search: { suited: "luxury" } },
  { key: "student", filter: (p) => p.suited_for.includes("student"), search: { suited: "student" } },
  { key: "professional", filter: (p) => p.suited_for.includes("professional"), search: { suited: "professional" } },
];
function SectionTitle({ title, sub }) {
  return (<div className="mb-8 max-w-2xl">
    <h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>
    {sub && <p className="mt-2 text-muted-foreground">{sub}</p>}
  </div>);
}
function HomePage() {
  const { t } = useTranslation();
  const { data: all } = useSuspenseQuery(homeQuery);
  const { data: coupons } = useSuspenseQuery(couponsQuery);
  useEffect(() => {
    if (
        !("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
        return;
    }

    const sections = document.querySelectorAll(
        "main section.container-page"
    );

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add(
                        "stayplex-scroll-reveal"
                    );

                    observer.unobserve(entry.target);
                }
            });
        },
        {
            threshold: 0,
            rootMargin: "0px 0px -30px 0px"
        }
    );

    sections.forEach((section) => {
        if (
            section.getBoundingClientRect().top >=
            window.innerHeight
        ) {
            observer.observe(section);
        }
    });

    return () => observer.disconnect();
}, []);
  const [tab, setTab] = useState("verified");
  const active = COLLECTIONS.find((c) => c.key === tab) ?? COLLECTIONS[0];
  const shown = all.filter((p) => active?.filter(p)).slice(0, 6);
  const cityCounts = new Map();
  for (const p of all)
    cityCounts.set(p.city, (cityCounts.get(p.city) ?? 0) + 1);
  const cities = [...cityCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12);
  return (<>
    <section className="relative isolate hero-photo-fallback">
      <img onError={e => { e.currentTarget.style.visibility = "hidden" }} src={hero.url} alt="Illustrative hotel exterior" width={1792} height={1008} fetchPriority="high" className="absolute inset-0 -z-10 size-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-linear-to-b from-black/55 via-black/25 to-background" />
      <div className="container-page pb-10 pt-16 sm:pt-24 lg:pt-28">
        <p className="text-sm font-semibold uppercase tracking-widest text-white/85">{t("tagline")}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold leading-[1.08] text-white sm:text-5xl lg:text-6xl">{t("hero.title")}</h1>
        <p className="mt-4 max-w-xl text-base text-white/90 sm:text-lg">{t("hero.sub")}</p>
        <div className="mt-10"><SearchPanel /></div>
      </div>
    </section>

    <section className="container-page pt-16">
      <SectionTitle title={t("sections.categories")} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {CATEGORY_TILES.map(({ key, icon: Icon, search, note }) => (<Link key={key} to="/search" search={search} className="group rounded-2xl border bg-card p-5 shadow-soft transition-colors hover:border-primary">
          <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground"><Icon className="size-5" /></span>
          <p className="mt-4 font-semibold">{t(`tabs.${key}`)}</p>
          <p className="text-xs text-muted-foreground">{note}</p>
        </Link>))}
      </div>
    </section>

    <section className="container-page pt-20">
      <SectionTitle title={t("sections.destinations")} sub={t("sections.destinationsSub")} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {cities.map(([city, n]) => (<Link key={city} to="/search" search={{ city }} className="flex items-center justify-between gap-3 rounded-2xl border bg-card px-5 py-4 transition-colors hover:border-primary hover:bg-accent">
          <span className="min-w-0">
            <span className="block truncate font-display text-lg font-semibold">{city}</span>
            <span className="text-xs text-muted-foreground">{n} {n === 1 ? "stay" : "stays"} listed</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>))}
      </div>
    </section>

    <section className="container-page pt-20">
      <SectionTitle
        title={t("sections.featured")}
        sub="Discover hotels, PGs, rooms and flats listed by property owners."
      />
      <div role="tablist" aria-label="Collections" className="mb-6 flex gap-2 overflow-x-auto pb-4">
        {COLLECTIONS.map((c) => (<button key={c.key} role="tab" type="button" aria-selected={tab === c.key} onClick={() => setTab(c.key)} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors", tab === c.key ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}>
          {t(`sections.${c.key}`)}
        </button>))}
      </div>
      {shown.length ? (<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{shown.map((p) => <PropertyCard key={p.id} property={p} />)}</div>) : (<EmptyState title={t("filters.none")} />)}
      <div className="mt-8">
        <Button asChild variant="outline" className="rounded-full"><Link to="/search" search={active?.search ?? {}}>{t("sections.viewAll")}<ArrowRight /></Link></Button>
      </div>
    </section>

    {coupons.length > 0 && (<section className="container-page pt-20">
      <SectionTitle title={t("sections.offers")} />
      <div className="grid gap-4 sm:grid-cols-2">
        {coupons.slice(0, 2).map((c) => (<Link key={c.id} to="/offers" className="flex items-center justify-between gap-4 rounded-2xl border border-dashed border-saffron bg-saffron/10 p-6 transition-colors hover:bg-saffron/20">
          <span>
            <span className="block font-display text-xl font-semibold">{c.description}</span>
            <span className="text-sm text-muted-foreground">{c.min_amount > 0 ? `On bookings from ${inr(c.min_amount)}` : "On any booking"}</span>
          </span>
          <span className="shrink-0 rounded-lg bg-card px-3 py-2 font-mono text-sm font-bold tracking-wider">{c.code}</span>
        </Link>))}
      </div>
    </section>)}

    <section className="container-page pt-20">
      <SectionTitle title={t("sections.how")} />
      <ol className="grid gap-6 md:grid-cols-3">
        {[
          { icon: Search, h: "Search", p: "Pick hotels or rentals, a city or locality, and narrow by price, amenities and occupancy." },
          { icon: CalendarCheck, h: "Request", p: "Send a booking request for your dates, or a rental application with your move-in date. The full price is shown first." },
          { icon: KeyRound, h: "Move in", p: "The property accepts, and you follow every request, status and ticket from your dashboard." },
        ].map(({ icon: Icon, h, p }, i) => (<li key={h} className="rounded-2xl border bg-card p-6">
          <div className="flex items-center gap-3">
            <span className="font-display text-3xl font-semibold text-primary">{i + 1}</span>
            <Icon className="size-5 text-muted-foreground" />
          </div>
          <h3 className="mt-3 text-lg font-semibold">{h}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{p}</p>
        </li>))}
      </ol>
    </section>

    <section className="container-page pt-20">
      <SectionTitle title={t("sections.why")} />
      <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: IndianRupee, h: "Prices shown up front", p: "Rent, deposit and maintenance, or the nightly total, appear before you send a request." },
          { icon: BadgeCheck, h: "Reviewed listings", p: "Every property is checked by an administrator before it appears, and verified ones carry a badge." },
          { icon: GraduationCap, h: "Short and long stays", p: "One account for a weekend hotel, a semester in a PG or a year in a flat." },
          { icon: Languages, h: "English and हिंदी", p: "Switch language at any time from the top bar. Light and dark mode too." },
        ].map(({ icon: Icon, h, p }) => (<div key={h}>
          <Icon className="size-6 text-primary" />
          <h3 className="mt-3 font-sans text-base font-semibold tracking-normal">{h}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{p}</p>
        </div>))}
      </div>
    </section>

    <section className="container-page pt-20">
      <div className="grid items-center gap-6 rounded-3xl bg-primary p-8 text-primary-foreground sm:p-12 md:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <ShieldCheck className="size-7" />
          <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">Own a hotel, PG or flat?</h2>
          <p className="mt-2 max-w-xl opacity-90">Apply once with your existing account, get approved, and manage listings, bookings and rental applications from one dashboard.</p>
        </div>
        <Button asChild size="lg" variant="secondary" className="rounded-full"><Link to="/list-your-property">{t("nav.list")}<ArrowRight /></Link></Button>
      </div>
    </section>

    <section className="container-page max-w-3xl pt-20">
      <SectionTitle title={t("sections.faq")} />
      <Accordion type="single" collapsible>
        {FAQS.slice(0, 5).map((f) => (<AccordionItem key={f.q} value={f.q}>
          <AccordionTrigger className="text-left text-base">{f.q}</AccordionTrigger>
          <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
        </AccordionItem>))}
      </Accordion>
      <Button asChild variant="link" className="mt-2 px-0"><Link to="/help">More help<ArrowRight /></Link></Button>
    </section>
  </>);
}
