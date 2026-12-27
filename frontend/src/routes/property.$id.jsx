import ContactOwner from '@/components/site/ContactOwner';
import PropertyReviews from '@/components/site/PropertyReviews';
import { useParams } from "@/lib/router";
import { Link } from "@/lib/router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BadgeCheck, Check, Flag, Heart, MapPin, Scale, Share2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LazyMap } from "@/components/site/LazyMap";
import { PropertyCard } from "@/components/site/PropertyCard";
import { BookingPanel, RentalPanel } from "@/components/site/RequestPanels";
import { useAppState, useWishlist, useUser } from "@/lib/app-state";
import { AMENITY_LABELS, CATEGORY_LABELS, FURNISHING_LABELS, GENDER_LABELS, OCCUPANCY_LABELS } from "@/lib/catalog";
import { propertyQuery, similarQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";
export default PropertyPage;
function PropertyPage() {
    const { id } = useParams();
    const { t } = useTranslation();
    const { data: p } = useSuspenseQuery(propertyQuery(id));
    const similar = useQuery(similarQuery(p));
    const { ids, toggle } = useWishlist();
    const { compare, toggleCompare } = useAppState();
    const { user } = useUser();
    const [img, setImg] = useState(0);
    const saved = ids.includes(p.id);
    const short = p.stay_type === "short";
    const share = async () => {
        const url = window.location.href;
        try {
            if (navigator.share)
                await navigator.share({ title: p.title, url });
            else {
                await navigator.clipboard.writeText(url);
                toast.success("Link copied");
            }
        }
        catch {
            /* the visitor closed the share sheet */
        }
    };
    const facts = [
        ["Type", CATEGORY_LABELS[p.category] ?? p.category],
        [short ? "Rooms" : "Vacancies", String(p.total_units)],
        [short ? "Guests per room" : "Max occupants", String(p.max_guests)],
        ["Furnishing", FURNISHING_LABELS[p.furnishing] ?? p.furnishing],
        ...(!short ? [["Open to", GENDER_LABELS[p.gender_pref] ?? p.gender_pref]] : []),
        ...(p.occupancy.length ? [["Occupancy", p.occupancy.map((o) => OCCUPANCY_LABELS[o] ?? o).join(", ")]] : []),
    ];
    return (<div className="container-page py-8">
      {p.status !== "approved" && (<p role="status" className="mb-6 rounded-xl border border-saffron bg-saffron/15 p-4 text-sm">This listing is <strong>{p.status}</strong> and only visible to you and administrators.</p>)}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="uppercase tracking-wider text-primary">{CATEGORY_LABELS[p.category]}</span>
            {p.is_verified && <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-success"><BadgeCheck className="size-3.5"/>{t("common.verified")}</span>}
            {p.is_demo && <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">{t("sections.demoNote")}</span>}
          </div>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{p.title}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-muted-foreground"><MapPin className="size-4 shrink-0"/>{[p.address, p.locality, p.city, p.state, p.pincode].filter(Boolean).join(", ")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="rounded-full" aria-pressed={saved} onClick={() => void toggle(p.id)}><Heart className={cn(saved && "fill-destructive text-destructive")}/>{saved ? t("common.saved") : t("common.save")}</Button>
          <Button variant="outline" size="sm" className="rounded-full" aria-pressed={compare.includes(p.id)} onClick={() => toggleCompare(p.id)}><Scale />{t("common.compare")}</Button>
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => void share()}><Share2 />{t("common.share")}</Button>
        </div>
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-[minmax(0,1fr)_9rem]">
        <div className="aspect-[3/2] overflow-hidden rounded-2xl bg-muted lg:aspect-[16/9]">
          {p.images[img] && <img onError={e=>{e.currentTarget.style.visibility="hidden"}} src={p.images[img]} alt={p.is_demo?"Illustrative accommodation photo":`${p.title} — photo ${img + 1}`} width={1536} height={1024} fetchPriority="high" className="size-full object-cover"/>}
        </div>
        {p.images.length > 1 && (<div className="flex gap-3 overflow-x-auto lg:flex-col">
            {p.images.map((src, i) => (<button key={src+i} type="button" onClick={() => setImg(i)} aria-label={`Show photo ${i + 1}`} aria-pressed={img === i} className={cn("aspect-[3/2] w-28 shrink-0 overflow-hidden rounded-xl border-2 lg:w-full", img === i ? "border-primary" : "border-transparent opacity-80 hover:opacity-100")}>
                <img onError={e=>{e.currentTarget.style.visibility="hidden"}} src={src} alt="" loading="lazy" className="size-full object-cover"/>
              </button>))}
          </div>)}
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-10">
          <section>
            <h2 className="text-xl font-semibold">About this stay</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-muted-foreground">{p.description}</p>
            <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {facts.map(([k, v]) => (<div key={k} className="rounded-xl border bg-card p-4"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="mt-1 font-semibold">{v}</dd></div>))}
            </dl>
          </section>
          <section>
            <h2 className="text-xl font-semibold">Amenities</h2>
            {p.amenities.length ? (<ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {p.amenities.map((a) => <li key={a} className="flex items-center gap-2 text-sm"><Check className="size-4 text-success"/>{AMENITY_LABELS[a] ?? a}</li>)}
              </ul>) : <p className="mt-3 text-sm text-muted-foreground">The owner has not listed amenities.</p>}
          </section>
          <section className="grid gap-6 sm:grid-cols-2">
            <div><h2 className="text-xl font-semibold">House rules</h2><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.house_rules || "Not provided."}</p></div>
            <div><h2 className="text-xl font-semibold">{short ? "Cancellation" : "Notice period"}</h2><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.cancellation_policy || "Not provided."}</p></div>
          </section>
          <section>
            <h2 className="text-xl font-semibold">Location</h2>
            <p className="mb-4 mt-2 text-sm text-muted-foreground">{p.locality}, {p.city} {p.pincode}</p>
            <LazyMap properties={[p]} className="h-80"/>
          </section>
          {p.status === 'approved' && !p.is_demo && (
    <PropertyReviews
        key={`${p.id}:${user?.id || 'guest'}`}
        propertyId={p.id}
        user={user}
    />
)}
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
            <Link to="/help" search={{ about: p.title }}><Flag />Report this listing</Link>
          </Button>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border bg-card p-6 shadow-soft">
            {p.status !== "approved" ? (<p className="text-sm text-muted-foreground">Requests open once this listing is approved.</p>) : short ? <BookingPanel property={p}/> : <RentalPanel property={p}/>}
            {p.status === 'approved' && (
    <div className="mt-4">
        <ContactOwner propertyId={p.id} />
    </div>
)}
          </div>
        </aside>
      </div>

      {similar.data && similar.data.length > 0 && (<section className="mt-16">
          <h2 className="mb-6 text-2xl font-semibold">Similar stays</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{similar.data.map((s) => <PropertyCard key={s.id} property={s}/>)}</div>
        </section>)}
    </div>);
}
