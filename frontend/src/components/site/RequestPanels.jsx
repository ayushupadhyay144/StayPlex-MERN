import { useNavigate } from "@/lib/router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SignInButtons } from "@/components/site/AuthControls";
import { api } from "@/lib/api";
import { useAppState, useUser } from "@/lib/app-state";
import { addDays, errorMessage, inr, isoDate, nightsBetween, toIndianE164 } from "@/lib/catalog";
function Row({ label, value, strong = false }) {
    return (<div className={`flex justify-between gap-4 text-sm ${strong ? "border-t pt-3 text-base font-bold" : ""}`}>
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span>{value}</span>
    </div>);
}
function SignInPrompt({ path }) {
    const { t } = useTranslation();
    const { lang } = useAppState();
    return (<div className="rounded-xl bg-secondary p-4">
      <p className="mb-3 text-sm">{t("common.signInFirst")}</p>
      <SignInButtons locale={lang} callbackURL={path} errorCallbackURL="/sign-in"/>
    </div>);
}
export function BookingPanel({ property: p }) {
    const { t } = useTranslation();
    const { user } = useUser();
    const navigate = useNavigate();
    const qc = useQueryClient();
    const [today, setToday] = useState("");
    const [checkIn, setCheckIn] = useState("");
    const [checkOut, setCheckOut] = useState("");
    const [rooms, setRooms] = useState(1);
    const [guests, setGuests] = useState(Math.min(2, p.max_guests));
    const [couponInput, setCouponInput] = useState("");
    const [coupon, setCoupon] = useState("");
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        const now = isoDate(new Date());
        setToday(now);
        setCheckIn(addDays(now, 1));
        setCheckOut(addDays(now, 2));
    }, []);
    useEffect(() => {
        if (user?.name)
            setName((n) => n || (user.name ?? ""));
    }, [user?.name]);
    const nights = nightsBetween(checkIn, checkOut);
    const valid = nights > 0 && nights <= 30 && rooms >= 1 && rooms <= 10;
    const quote = useQuery({
        queryKey: ["quote", p.id, checkIn, checkOut, rooms, coupon],
        enabled: valid,
        retry: false,
        queryFn: async () => {
            const { data, error } = await api("/bookings/quote", "POST", { _property_id: p.id, _check_in: checkIn, _check_out: checkOut, _rooms: rooms, ...(coupon ? { _coupon: coupon } : {}) });
            if (error)
                throw new Error(error.message);
            return data;
        },
    });
    const q = quote.data;
    const submit = async (e) => {
        e.preventDefault();
        const e164 = toIndianE164(phone);
        if (!e164)
            return void toast.error("Enter a valid 10-digit Indian mobile number");
        if (name.trim().length < 2)
            return void toast.error("Enter the guest's full name");
        setBusy(true);
        const { data, error } = await api("/me/bookings", "POST", {
            _property_id: p.id, _check_in: checkIn, _check_out: checkOut, _rooms: rooms, _guests: guests, _guest_name: name.trim(), _guest_phone: e164, ...(coupon ? { _coupon: coupon } : {}),
        });
        setBusy(false);
        if (error) {
            toast.error(errorMessage(error));
            void quote.refetch();
            return;
        }
        toast.success(`Booking request ${data.booking_code} sent`);
        await qc.invalidateQueries({ queryKey: ["quote", p.id] });
        await qc.invalidateQueries({ queryKey: ["my"] });
        void navigate({ to: "/dashboard", search: { tab: "bookings" } });
    };
    return (<form onSubmit={submit} className="space-y-4">
      <p><span className="text-2xl font-bold">{inr(p.price)}</span> <span className="text-sm text-muted-foreground">{t("common.perNight")} · per room</span></p>
      <div className="grid grid-cols-2 gap-3">
        <div><Label htmlFor="b-in">{t("search.checkIn")}</Label><Input id="b-in" type="date" required min={today} value={checkIn} onChange={(e) => { setCheckIn(e.target.value); if (e.target.value && checkOut <= e.target.value)
        setCheckOut(addDays(e.target.value, 1)); }}/></div>
        <div><Label htmlFor="b-out">{t("search.checkOut")}</Label><Input id="b-out" type="date" required min={checkIn ? addDays(checkIn, 1) : today} value={checkOut} onChange={(e) => setCheckOut(e.target.value)}/></div>
        <div><Label htmlFor="b-rooms">{t("search.rooms")}</Label><Input id="b-rooms" type="number" required min={1} max={Math.min(10, p.total_units)} value={rooms} onChange={(e) => setRooms(Number(e.target.value))}/></div>
        <div><Label htmlFor="b-guests">{t("search.guests")}</Label><Input id="b-guests" type="number" required min={1} max={p.max_guests * Math.max(rooms, 1)} value={guests} onChange={(e) => setGuests(Number(e.target.value))}/></div>
      </div>
      <p className="text-xs text-muted-foreground">Up to {p.max_guests} guests per room.</p>
      <div>
        <Label htmlFor="b-coupon">Coupon code</Label>
        <div className="flex gap-2">
          <Input id="b-coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="Optional" maxLength={20}/>
          <Button type="button" variant="outline" onClick={() => setCoupon(couponInput.trim())}>Apply</Button>
        </div>
        {q?.coupon_error && <p role="alert" className="mt-1 text-xs text-destructive">{q.coupon_error}</p>}
      </div>

      <div className="space-y-2 rounded-xl bg-secondary p-4" aria-live="polite">
        {!valid ? (<p className="text-sm text-muted-foreground">Choose dates of 1 to 30 nights to see the price.</p>) : quote.isLoading ? (<p className="text-sm text-muted-foreground">{t("common.loading")}</p>) : quote.error ? (<p role="alert" className="text-sm text-destructive">{quote.error.message}</p>) : q ? (<>
            <Row label={`${inr(q.nightly_price)} × ${q.nights} ${q.nights === 1 ? "night" : "nights"} × ${q.rooms} ${q.rooms === 1 ? "room" : "rooms"}`} value={inr(q.subtotal)}/>
            {q.discount > 0 && <Row label={`Coupon ${coupon}`} value={`− ${inr(q.discount)}`}/>}
            <Row label="Total" value={inr(q.total)} strong/>
            <p className="text-xs text-muted-foreground">No other charges are added by StayPlex. You pay the property directly; online payment is not available yet.</p>
            <p className={`text-xs font-semibold ${q.available ? "text-success" : "text-destructive"}`}>
              {q.available ? `${q.rooms_left} ${q.rooms_left === 1 ? "room" : "rooms"} left for these dates` : `Only ${q.rooms_left} ${q.rooms_left === 1 ? "room is" : "rooms are"} free for these dates`}
            </p>
          </>) : null}
      </div>

      {user ? (<>
          <div><Label htmlFor="b-name">Guest full name</Label><Input id="b-name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name"/></div>
          <div><Label htmlFor="b-phone">Mobile number (+91)</Label><Input id="b-phone" required inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" autoComplete="tel"/></div>
          <Button type="submit" size="lg" className="w-full rounded-xl" disabled={busy || !valid || !q?.available || !!q?.coupon_error}>{busy ? t("common.loading") : t("common.book")}</Button>
        </>) : (<SignInPrompt path={`/property/${p.id}`}/>)}
    </form>);
}
export function RentalPanel({ property: p }) {
    const { t } = useTranslation();
    const { user } = useUser();
    const navigate = useNavigate();
    const qc = useQueryClient();
    const [today, setToday] = useState("");
    const [form, setForm] = useState({ name: "", phone: "", moveIn: "", months: "11", occupants: "1", occupation: "", visit: "", message: "" });
    const [busy, setBusy] = useState(false);
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
    useEffect(() => setToday(isoDate(new Date())), []);
    useEffect(() => {
        if (user?.name)
            setForm((f) => (f.name ? f : { ...f, name: user.name ?? "" }));
    }, [user?.name]);
    const submit = async (e) => {
        e.preventDefault();
        if (!user)
            return;
        const e164 = toIndianE164(form.phone);
        if (!e164)
            return void toast.error("Enter a valid 10-digit Indian mobile number");
        setBusy(true);
        const { error } = await api("/me/rentals", "POST", {
            user_id: user.id, property_id: p.id, applicant_name: form.name.trim(), applicant_phone: e164, move_in: form.moveIn,
            duration_months: Number(form.months), occupants: Number(form.occupants), occupation: form.occupation.trim(), message: form.message.trim(),
            ...(form.visit ? { visit_date: form.visit } : {}),
        });
        setBusy(false);
        if (error)
            return void toast.error(errorMessage(error));
        toast.success("Rental application sent to the owner");
        await qc.invalidateQueries({ queryKey: ["my"] });
        void navigate({ to: "/dashboard", search: { tab: "rentals" } });
    };
    return (<form onSubmit={submit} className="space-y-4">
      <p><span className="text-2xl font-bold">{inr(p.price)}</span> <span className="text-sm text-muted-foreground">{t("common.perMonth")}</span></p>
      <div className="space-y-2 rounded-xl bg-secondary p-4">
        <Row label="Monthly rent" value={inr(p.price)}/>
        <Row label="Maintenance (monthly)" value={p.maintenance ? inr(p.maintenance) : "Included"}/>
        <Row label="Security deposit (refundable)" value={inr(p.security_deposit)}/>
        <Row label="Due at move-in" value={inr(p.price + p.maintenance + p.security_deposit)} strong/>
        <p className="text-xs text-muted-foreground">Electricity and other usage charges are settled with the owner. You pay the owner directly. Online UPI rent payments are available in My Rentals for accepted rental agreements with approved payment settings.</p>
      </div>
      {user ? (<>
          <div><Label htmlFor="r-name">Full name</Label><Input id="r-name" required minLength={2} maxLength={80} value={form.name} onChange={set("name")} autoComplete="name"/></div>
          <div><Label htmlFor="r-phone">Mobile number (+91)</Label><Input id="r-phone" required inputMode="tel" value={form.phone} onChange={set("phone")} placeholder="98765 43210" autoComplete="tel"/></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="r-move">{t("search.moveIn")}</Label><Input id="r-move" type="date" required min={today} value={form.moveIn} onChange={set("moveIn")}/></div>
            <div><Label htmlFor="r-months">Months</Label><Input id="r-months" type="number" required min={1} max={36} value={form.months} onChange={set("months")}/></div>
            <div><Label htmlFor="r-occ">Occupants</Label><Input id="r-occ" type="number" required min={1} max={Math.min(10, p.max_guests)} value={form.occupants} onChange={set("occupants")}/></div>
            <div><Label htmlFor="r-visit">Visit date (optional)</Label><Input id="r-visit" type="date" min={today} value={form.visit} onChange={set("visit")}/></div>
          </div>
          <div><Label htmlFor="r-job">Student or working at (optional)</Label><Input id="r-job" maxLength={80} value={form.occupation} onChange={set("occupation")}/></div>
          <div><Label htmlFor="r-msg">Message to the owner (optional)</Label><Textarea id="r-msg" maxLength={1000} rows={3} value={form.message} onChange={set("message")}/></div>
          <Button type="submit" size="lg" className="w-full rounded-xl" disabled={busy}>{busy ? t("common.loading") : t("common.apply")}</Button>
        </>) : (<SignInPrompt path={`/property/${p.id}`}/>)}
    </form>);
}
