import { useNavigate, useSearch } from "@/lib/router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LayoutGrid, List, Map as MapIcon, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LazyMap } from "@/components/site/LazyMap";
import { EmptyState } from "@/components/site/PageHeader";
import { PropertyCard } from "@/components/site/PropertyCard";
import { AMENITIES, CATEGORY_LABELS, CITIES, FURNISHING_LABELS, GENDER_LABELS, LONG_CATEGORIES, OCCUPANCY_LABELS, SHORT_CATEGORIES } from "@/lib/catalog";
import { PAGE_SIZE, searchQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";
const STR = ["stay", "category", "city", "q", "amenities", "gender", "occ", "furnishing", "suited", "sort", "view", "checkIn", "checkOut", "moveIn"];
const NUM = ["min", "max", "page", "guests", "rooms"];
// Keeps only filters that are set, so the address stays short and shareable.
function parseSearch(raw) {
    const out = {};
    for (const k of STR) {
        const v = raw[k];
        if (typeof v === "string" && v.trim())
            out[k] = v.trim().slice(0, 120);
    }
    for (const k of NUM) {
        const n = Number(raw[k]);
        if (Number.isFinite(n) && n > 0)
            out[k] = Math.floor(n);
    }
    if (raw["verified"] === true || raw["verified"] === "true")
        out.verified = true;
    return out;
}
export default SearchPage;
function Filters({ s, update, clear }) {
    const { t } = useTranslation();
    const [min, setMin] = useState(s.min ? String(s.min) : "");
    const [max, setMax] = useState(s.max ? String(s.max) : "");
    useEffect(() => {
        setMin(s.min ? String(s.min) : "");
        setMax(s.max ? String(s.max) : "");
    }, [s.min, s.max]);
    const cats = s.stay === "short" ? SHORT_CATEGORIES : s.stay === "long" ? LONG_CATEGORIES : [...SHORT_CATEGORIES, ...LONG_CATEGORIES];
    const selectedCats = (s.category ?? "").split(",").filter(Boolean);
    const am = (s.amenities ?? "").split(",").filter(Boolean);
    const toggleIn = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).join(",") || undefined;
    const group = "space-y-3 border-b py-5 first:pt-0";
    const legend = "text-sm font-semibold";
    return (<div>
      <fieldset className={group}>
        <legend className={legend}>Stay length</legend>
        <div className="flex gap-2">
          {[["", t("search.any")], ["short", "Nightly"], ["long", "Monthly"]].map(([v, l]) => (<button key={v} type="button" aria-pressed={(s.stay ?? "") === v} onClick={() => update({ stay: v || undefined, category: undefined })} className={cn("rounded-full border px-3 py-1.5 text-sm", (s.stay ?? "") === v ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}>{l}</button>))}
        </div>
      </fieldset>
      <fieldset className={group}>
        <legend className={legend}>{t("search.type")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {cats.map((c) => (<Label key={c} className="flex items-center gap-2 text-sm font-normal">
              <Checkbox checked={selectedCats.includes(c)} onCheckedChange={() => update({ category: toggleIn(selectedCats, c) })}/>{CATEGORY_LABELS[c]}
            </Label>))}
        </div>
      </fieldset>
      <fieldset className={group}>
        <legend className={legend}>City</legend>
        <Select value={s.city ?? "all"} onValueChange={(v) => update({ city: v === "all" ? undefined : v })}>
          <SelectTrigger className="w-full" aria-label="City"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All cities</SelectItem>
            {CITIES.map((c) => <SelectItem key={c.city} value={c.city}>{c.city}, {c.state}</SelectItem>)}
          </SelectContent>
        </Select>
      </fieldset>
      <fieldset className={group}>
        <legend className={legend}>{t("filters.price")} (₹)</legend>
        <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); update({ min: Number(min) || undefined, max: Number(max) || undefined }); }}>
          <div><Label htmlFor="f-min" className="text-xs text-muted-foreground">{t("filters.min")}</Label><Input id="f-min" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))}/></div>
          <div><Label htmlFor="f-max" className="text-xs text-muted-foreground">{t("filters.max")}</Label><Input id="f-max" inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))}/></div>
          <Button type="submit" variant="outline">Apply</Button>
        </form>
      </fieldset>
      <fieldset className={group}>
        <Label className="flex items-center gap-2 text-sm font-semibold"><Checkbox checked={!!s.verified} onCheckedChange={(c) => update({ verified: c === true ? true : undefined })}/>{t("filters.verified")}</Label>
      </fieldset>
      <fieldset className={group}>
        <legend className={legend}>{t("filters.amenities")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {AMENITIES.map((a) => (<Label key={a.key} className="flex items-center gap-2 text-sm font-normal">
              <Checkbox checked={am.includes(a.key)} onCheckedChange={() => update({ amenities: toggleIn(am, a.key) })}/>{a.label}
            </Label>))}
        </div>
      </fieldset>
      {s.stay !== "short" && (<>
          {[["gender", t("filters.gender"), { boys: GENDER_LABELS["boys"], girls: GENDER_LABELS["girls"], coliving: GENDER_LABELS["coliving"] }], ["occ", t("filters.occupancy"), OCCUPANCY_LABELS], ["furnishing", t("filters.furnishing"), FURNISHING_LABELS]].map(([key, label, opts]) => (<fieldset key={key} className={group}>
              <legend className={legend}>{label}</legend>
              <div className="flex flex-wrap gap-2">
                {Object.entries(opts).map(([v, l]) => (<button key={v} type="button" aria-pressed={s[key] === v} onClick={() => update({ [key]: s[key] === v ? undefined : v })} className={cn("rounded-full border px-3 py-1.5 text-sm", s[key] === v ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}>{l}</button>))}
              </div>
            </fieldset>))}
        </>)}
      <Button variant="ghost" className="mt-4 w-full" onClick={clear}>{t("filters.clear")}</Button>
    </div>);
}
function SearchPage() {
    const { t } = useTranslation();
    const s = parseSearch(useSearch());
    const deps = s;
    const navigate = useNavigate();
    const { data } = useSuspenseQuery(searchQuery(deps));
    const [text, setText] = useState(s.q ?? "");
    const update = (patch) => void navigate({ to: ".", search: (prev) => parseSearch({ ...prev, page: undefined, ...patch }), replace: true });
    const clear = () => void navigate({ to: ".", search: parseSearch({ view: s.view }), replace: true });
    useEffect(() => setText(s.q ?? ""), [s.q]);
    // Debounced so typing does not send a request per keystroke.
    useEffect(() => {
        if (text.trim() === (s.q ?? ""))
            return;
        const id = setTimeout(() => update({ q: text.trim() || undefined }), 400);
        return () => clearTimeout(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [text]);
    const view = s.view === "list" || s.view === "map" ? s.view : "grid";
    const page = s.page ?? 1;
    const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
    return (<div className="container-page py-8">
      <h1 className="text-3xl font-semibold">{s.city ? `Stays in ${s.city}` : "Find a stay"}</h1>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <Label htmlFor="search-text" className="sr-only">{t("search.placeholder")}</Label>
          <Input id="search-text" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("search.placeholder")} className="h-11"/>
        </div>
        <Select value={s.sort ?? "relevance"} onValueChange={(v) => update({ sort: v === "relevance" ? undefined : v })}>
          <SelectTrigger className="h-11 w-48" aria-label={t("filters.sort")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="relevance">{t("filters.relevance")}</SelectItem>
            <SelectItem value="price_asc">{t("filters.priceAsc")}</SelectItem>
            <SelectItem value="price_desc">{t("filters.priceDesc")}</SelectItem>
            <SelectItem value="newest">{t("filters.newest")}</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex rounded-full border p-1" role="group" aria-label="View">
          {[["grid", LayoutGrid, t("filters.grid")], ["list", List, t("filters.list")], ["map", MapIcon, t("filters.map")]].map(([v, Icon, label]) => (<button key={v} type="button" aria-pressed={view === v} aria-label={label} title={label} onClick={() => void navigate({ to: ".", search: (prev) => parseSearch({ ...prev, view: v === "grid" ? undefined : v }), replace: true })} className={cn("flex size-9 items-center justify-center rounded-full", view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent")}>
              <Icon className="size-4"/>
            </button>))}
        </div>
        <Sheet>
          <SheetTrigger asChild><Button variant="outline" className="h-11 lg:hidden"><SlidersHorizontal />{t("filters.title")}</Button></SheetTrigger>
          <SheetContent side="left" className="w-80 overflow-y-auto p-6">
            <SheetTitle className="mb-4">{t("filters.title")}</SheetTitle>
            <Filters s={s} update={update} clear={clear}/>
          </SheetContent>
        </Sheet>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="hidden lg:block" aria-label={t("filters.title")}><Filters s={s} update={update} clear={clear}/></aside>
        <section aria-live="polite">
          <p className="mb-4 text-sm text-muted-foreground">{t("filters.results", { count: data.total })}</p>
          {data.items.length === 0 ? (<EmptyState title={t("filters.none")}><Button variant="outline" onClick={clear}>{t("filters.clear")}</Button></EmptyState>) : view === "map" ? (<LazyMap properties={data.items}/>) : (<div className={view === "list" ? "grid gap-5" : "grid gap-6 sm:grid-cols-2 xl:grid-cols-3"}>
              {data.items.map((p, i) => <PropertyCard key={p.id} property={p} layout={view} priority={i < 3}/>)}
            </div>)}
          {pages > 1 && (<nav className="mt-10 flex items-center justify-center gap-3" aria-label="Pages">
              <Button variant="outline" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>Previous</Button>
              <span className="text-sm text-muted-foreground">Page {Math.min(page, pages)} of {pages}</span>
              <Button variant="outline" disabled={page >= pages} onClick={() => update({ page: page + 1 })}>Next</Button>
            </nav>)}
        </section>
      </div>
    </div>);
}
