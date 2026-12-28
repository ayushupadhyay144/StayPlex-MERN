import { Link } from "@/lib/router";
import { useTranslation } from "react-i18next";
import { BadgeCheck, Heart, MapPin, Scale } from "lucide-react";
import { CATEGORY_LABELS, inr } from "@/lib/catalog";
import { useAppState, useWishlist } from "@/lib/app-state";
import { cn } from "@/lib/utils";
export function PropertyCard({ property: p, layout = "grid", priority = false }) {
    const { t } = useTranslation();
    const { ids, toggle } = useWishlist();
    const { compare, toggleCompare } = useAppState();
    const saved = ids.includes(p.id);
    const comparing = compare.includes(p.id);
    const list = layout === "list";
    return (<article className={cn("group relative overflow-hidden rounded-2xl border bg-card shadow-soft transition duration-300 ease-out hover:border-primary/40 hover:shadow-lift motion-safe:hover:-translate-y-1", list && "sm:grid sm:grid-cols-[18rem_minmax(0,1fr)]")}>
      <div className={cn("relative overflow-hidden bg-muted", list ? "aspect-[3/2] sm:aspect-auto sm:h-full" : "aspect-[3/2]")}>
        {p.images[0] && (<img onError={e=>{e.currentTarget.style.visibility="hidden"}} src={p.images[0]} alt={p.is_demo?"Illustrative accommodation photo":p.title} loading={priority ? "eager" : "lazy"} width={768} height={512} className="size-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.05]"/>)}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {p.is_verified && (<span className="inline-flex items-center gap-1 rounded-full bg-background/95 px-2 py-1 text-xs font-semibold text-success"><BadgeCheck className="size-3.5"/>{t("common.verified")}</span>)}
          {p.is_demo && <span className="rounded-full bg-foreground/80 px-2 py-1 text-xs font-medium text-background">{t("sections.demoNote")}</span>}
        </div>
        <button type="button" onClick={() => void toggle(p.id)} aria-pressed={saved} aria-label={saved ? `Remove ${p.title} from wishlist` : `Save ${p.title} to wishlist`} className="absolute right-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-background/95 text-foreground shadow-soft transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-ring">
          <Heart className={cn("size-4", saved && "fill-destructive text-destructive")}/>
        </button>
      </div>
      <div className="flex flex-col gap-2 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">{CATEGORY_LABELS[p.category] ?? p.category}</p>
        <h3 className="text-lg font-semibold leading-snug">
          <Link to="/property/$id" params={{ id: p.id }} className="after:absolute after:inset-0 focus-visible:outline-none">
            {p.title}
          </Link>
        </h3>
        <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0"/><span className="truncate">{p.locality ? `${p.locality}, ` : ""}{p.city}</span></p>
        {list && <p className="line-clamp-2 text-sm text-muted-foreground">{p.description}</p>}
        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <p>
            <span className="text-xl font-bold">{inr(p.price)}</span>{" "}
            <span className="text-xs text-muted-foreground">{p.stay_type === "short" ? t("common.perNight") : t("common.perMonth")}</span>
          </p>
          <button type="button" onClick={() => toggleCompare(p.id)} aria-pressed={comparing} className={cn("relative z-10 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring", comparing ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}>
            <Scale className="size-3.5"/>{t("common.compare")}
          </button>
        </div>
      </div>
    </article>);
}
export function CardSkeleton() {
    return (<div className="overflow-hidden rounded-2xl border bg-card">
      <div className="aspect-[3/2] animate-pulse bg-muted"/>
      <div className="space-y-3 p-4">
        <div className="h-3 w-20 animate-pulse rounded bg-muted"/>
        <div className="h-5 w-3/4 animate-pulse rounded bg-muted"/>
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted"/>
      </div>
    </div>);
}
