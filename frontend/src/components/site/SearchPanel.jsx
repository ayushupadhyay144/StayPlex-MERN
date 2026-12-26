import { useNavigate } from "@/lib/router";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { LocateFixed, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addDays, CITIES, isoDate } from "@/lib/catalog";
import { cn } from "@/lib/utils";
const TABS = [
    { key: "hotel", stay: "short", category: "hotel,resort,villa,guest_house,service_apartment" },
    { key: "pg", stay: "long", category: "pg" },
    { key: "room", stay: "long", category: "room,shared_room" },
    { key: "flat", stay: "long", category: "flat,house" },
    { key: "hostel", stay: "", category: "hostel" },
    { key: "homestay", stay: "short", category: "homestay" },
];
const COORDS = {
    Lucknow: [26.85, 80.95], Delhi: [28.61, 77.21], Noida: [28.54, 77.39], Gurugram: [28.46, 77.03], Mumbai: [19.08, 72.88],
    Bengaluru: [12.97, 77.59], Hyderabad: [17.39, 78.49], Pune: [18.52, 73.86], Chennai: [13.08, 80.27], Kolkata: [22.57, 88.36],
    Jaipur: [26.91, 75.79], Ahmedabad: [23.02, 72.57], Chandigarh: [30.73, 76.78], Dehradun: [30.32, 78.03], Varanasi: [25.32, 82.97],
    Kanpur: [26.45, 80.33], Goa: [15.3, 74.08],
};
function Field({ label, children, className }) {
    const id = useId();
    return (<div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <label htmlFor={id} className="text-xs font-semibold text-muted-foreground">{label}</label>
      {children(id)}
    </div>);
}
export function SearchPanel() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const listId = useId();
    const [tab, setTab] = useState("hotel");
    const [place, setPlace] = useState("");
    const [checkIn, setCheckIn] = useState("");
    const [checkOut, setCheckOut] = useState("");
    const [today, setToday] = useState("");
    const [guests, setGuests] = useState("2");
    const [rooms, setRooms] = useState("1");
    const [budget, setBudget] = useState("any");
    const [occ, setOcc] = useState("any");
    const [moveIn, setMoveIn] = useState("");
    const current = TABS.find((x) => x.key === tab) ?? TABS[0];
    const short = current.stay === "short";
    // Dates depend on the visitor's clock, so they are filled in after the page loads.
    useEffect(() => {
        const now = isoDate(new Date());
        setToday(now);
        setCheckIn(addDays(now, 1));
        setCheckOut(addDays(now, 2));
    }, []);
    const locate = () => {
        if (!("geolocation" in navigator)) {
            toast.error("Location is not available in this browser");
            return;
        }
        navigator.geolocation.getCurrentPosition(({ coords }) => {
            let best = "";
            let bestD = Infinity;
            for (const [city, [la, ln]] of Object.entries(COORDS)) {
                const d = (la - coords.latitude) ** 2 + (ln - coords.longitude) ** 2;
                if (d < bestD) {
                    bestD = d;
                    best = city;
                }
            }
            if (best && bestD < 4)
                setPlace(best);
            else
                toast.info("No listed city close to you yet. Type a city to search.");
        }, () => toast.error("We could not read your location. Type a city instead."), { timeout: 8000 });
    };
    const submit = (e) => {
        e.preventDefault();
        if (short && checkIn && checkOut && checkOut <= checkIn) {
            toast.error("Check-out must be after check-in");
            return;
        }
        void navigate({
            to: "/search",
            search: {
                ...(current.stay ? { stay: current.stay } : {}),
                category: current.category,
                ...(place.trim() ? { q: place.trim() } : {}),
                ...(short
                    ? { ...(checkIn ? { checkIn } : {}), ...(checkOut ? { checkOut } : {}), guests: Number(guests) || 2, rooms: Number(rooms) || 1 }
                    : { ...(budget !== "any" ? { max: Number(budget) } : {}), ...(occ !== "any" ? { occ } : {}), ...(moveIn ? { moveIn } : {}) }),
            },
        });
    };
    return (<div className="rounded-3xl border bg-card p-3 text-card-foreground shadow-lift sm:p-4">
      <div role="tablist" aria-label="Stay type" className="flex gap-1 overflow-x-auto pb-3">
        {TABS.map((x) => (<button key={x.key} role="tab" type="button" aria-selected={tab === x.key} onClick={() => setTab(x.key)} className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring", tab === x.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground")}>
            {t(`tabs.${x.key}`)}
          </button>))}
      </div>
      <form onSubmit={submit} className={cn("grid gap-3 sm:grid-cols-2", short ? "lg:grid-cols-[minmax(0,2fr)_1fr_1fr_0.7fr_0.7fr_auto]" : "lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_auto]")}>
        <Field label={short ? t("search.destination") : t("search.city")} className="sm:col-span-2 lg:col-span-1">
          {(id) => (<div className="relative">
              <Input id={id} list={listId} value={place} onChange={(e) => setPlace(e.target.value)} placeholder={t("search.placeholder")} autoComplete="off" className="h-11 pr-10"/>
              <datalist id={listId}>{CITIES.map((c) => <option key={c.city} value={c.city}>{c.state}</option>)}</datalist>
              <button type="button" onClick={locate} aria-label={t("search.nearMe")} title={t("search.nearMe")} className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground">
                <LocateFixed className="size-4"/>
              </button>
            </div>)}
        </Field>
        {short ? (<>
            <Field label={t("search.checkIn")}>{(id) => <Input id={id} type="date" min={today} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="h-11"/>}</Field>
            <Field label={t("search.checkOut")}>{(id) => <Input id={id} type="date" min={checkIn || today} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="h-11"/>}</Field>
            <Field label={t("search.guests")}>{(id) => <Input id={id} type="number" min={1} max={40} value={guests} onChange={(e) => setGuests(e.target.value)} className="h-11"/>}</Field>
            <Field label={t("search.rooms")}>{(id) => <Input id={id} type="number" min={1} max={10} value={rooms} onChange={(e) => setRooms(e.target.value)} className="h-11"/>}</Field>
          </>) : (<>
            <Field label={t("search.budget")}>
              {(id) => (<Select value={budget} onValueChange={setBudget}>
                  <SelectTrigger id={id} className="h-11 w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">{t("search.any")}</SelectItem>
                    <SelectItem value="6000">Up to ₹6,000</SelectItem>
                    <SelectItem value="10000">Up to ₹10,000</SelectItem>
                    <SelectItem value="20000">Up to ₹20,000</SelectItem>
                    <SelectItem value="35000">Up to ₹35,000</SelectItem>
                  </SelectContent>
                </Select>)}
            </Field>
            <Field label={t("search.occupancy")}>
              {(id) => (<Select value={occ} onValueChange={setOcc}>
                  <SelectTrigger id={id} className="h-11 w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">{t("search.any")}</SelectItem>
                    <SelectItem value="single">Single</SelectItem>
                    <SelectItem value="double">Double</SelectItem>
                    <SelectItem value="triple">Triple</SelectItem>
                  </SelectContent>
                </Select>)}
            </Field>
            <Field label={t("search.moveIn")}>{(id) => <Input id={id} type="date" min={today} value={moveIn} onChange={(e) => setMoveIn(e.target.value)} className="h-11"/>}</Field>
          </>)}
        <Button type="submit" size="lg" className="h-11 self-end rounded-xl sm:col-span-2 lg:col-span-1"><Search />{t("search.search")}</Button>
      </form>
    </div>);
}
