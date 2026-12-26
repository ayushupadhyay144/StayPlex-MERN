import CustomerTenantManagement from '@/components/site/CustomerTenantManagement';
import CustomerRentalAgreement from '@/components/site/CustomerRentalAgreement';
import BookingCancellation from '@/components/site/BookingCancellation';
import BookingPayment from '@/components/site/BookingPayment';
import DashboardSidebar from '@/components/site/DashboardSidebar';
import { useSearch } from "@/lib/router";
import { Link } from "@/lib/router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, QueryError, StatusBadge } from "@/components/site/PageHeader";
import { SignInButtons } from "@/components/site/AuthControls";
import { api } from "@/lib/api";
import { useAppState, useUser } from "@/lib/app-state";
import { errorMessage, formatDate, inr } from "@/lib/catalog";
import { cn } from "@/lib/utils";
const TABS = ["bookings", "rentals", "tickets"];
export default DashboardPage;
function DashboardPage() {
    const { t } = useTranslation();
    const { user, isPending } = useUser();
    const { lang } = useAppState();
    const s = useSearch();
    const tab = TABS.find((x) => x === s.tab) ?? "bookings";
    const qc = useQueryClient();
    const uid = user?.id ?? "";
    const bookings = useQuery({
        queryKey: ["my", "bookings", uid],
        enabled: !!user,
        queryFn: async () => {
            const { data, error } = await api("/me/bookings");
            if (error)
                throw new Error(error.message);
            return data ?? [];
        },
    });
    const rentals = useQuery({
        queryKey: ["my", "rentals", uid],
        enabled: !!user,
        queryFn: async () => {
            const { data, error } = await api("/me/rentals");
            if (error)
                throw new Error(error.message);
            return data ?? [];
        },
    });
    const tickets = useQuery({
        queryKey: ["my", "tickets", uid],
        enabled: !!user,
        queryFn: async () => {
            const { data, error } = await api("/me/tickets");
            if (error)
                throw new Error(error.message);
            return data ?? [];
        },
    });
    const act = async (run, done) => {
        const { error } = await run();
        if (error)
            toast.error(errorMessage(error));
        else
            toast.success(done);
        await qc.invalidateQueries({ queryKey: ["my"] });
    };
    if (isPending)
        return null;
    if (!user) {
        return (<div className="container-page py-20">
            <EmptyState title={t("common.signInFirst")}><SignInButtons locale={lang} callbackURL="/dashboard" errorCallbackURL="/sign-in" /></EmptyState>
        </div>);
    }
    const today = new Date().toISOString().slice(0, 10);
    const browse = <Button asChild className="rounded-full"><Link to="/search">Browse stays</Link></Button>;
    const card = "rounded-2xl border bg-card p-5";
    return (<>
        <PageHeader eyebrow={t("nav.dashboard")} title={`Hello${user.name ? `, ${user.name}` : ""}`} />
        <div className="container-page grid gap-6 py-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">

            <DashboardSidebar />

            <div className="min-w-0">
                <dl className="grid grid-cols-3 gap-3">
                    {[["bookings", bookings.data?.length], ["rentals", rentals.data?.length], ["tickets", tickets.data?.length]].map(([k, n]) => (<div key={k} className={card}><dt className="text-xs text-muted-foreground">{t(`dash.${k}`)}</dt><dd className="mt-1 text-2xl font-bold">{n ?? "–"}</dd></div>))}
                </dl>
                <div role="tablist" className="mt-8 flex gap-2 overflow-x-auto">
                    {TABS.map((x) => (<Link key={x} to="/dashboard" search={{ tab: x }} role="tab" aria-selected={tab === x} className={cn("shrink-0 rounded-full border px-4 py-2 text-sm font-medium", tab === x ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}>{t(`dash.${x}`)}</Link>))}
                </div>
                <div className="mt-6 space-y-4">
                    {tab === "bookings" && (bookings.error ? <QueryError error={bookings.error} /> : bookings.isLoading ? <div className="h-32 animate-pulse rounded-2xl bg-muted" /> : bookings.data?.length ? bookings.data.map((b) => (<article key={b.id} className={`${card} grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]`}>
                        <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className="font-mono">{b.booking_code}</span><StatusBadge status={b.status} /></p>
                            <h2 className="mt-1 truncate text-lg font-semibold"><Link to="/property/$id" params={{ id: b.property_id }} className="hover:underline">{b.properties?.title ?? "Stay"}</Link></h2>
                            <p className="text-sm text-muted-foreground">{formatDate(b.check_in)} to {formatDate(b.check_out)} · {b.nights} {b.nights === 1 ? "night" : "nights"} · {b.rooms} {b.rooms === 1 ? "room" : "rooms"} · {b.guests} guests</p>
                            <p className="mt-1 text-sm">
                                Total {inr(b.total)}
                                {b.discount > 0
                                    ? ` (saved ${inr(b.discount)} with ${b.coupon_code})`
                                    : ""}
                            </p>
                            {b.status === 'confirmed' && (
                                <Button
                                    asChild
                                    variant="outline"
                                    className="mt-3"
                                >
                                    <a href={`/api/me/bookings/${b.id}/voucher`}>
                                        Download Voucher (PDF)
                                    </a>
                                </Button>
                            )}

                            <BookingPayment booking={b} />

                            <BookingCancellation booking={b} />
                        </div>
                        {!b.payment_locked && ["requested", "confirmed"].includes(b.status) && b.check_in > today && (<Button variant="outline" className="self-start" onClick={() => {
                            if (window.confirm("Cancel this booking?"))
                                void act(() => api("/me/bookings/cancel", "POST", { _booking_id: b.id }), "Booking cancelled");
                        }}>Cancel booking</Button>)}
                    </article>)) : <EmptyState title={t("dash.empty")}>Your hotel and homestay booking requests appear here.{browse}</EmptyState>)}
                    {tab === "rentals" && <CustomerTenantManagement />}
                    {tab === "rentals" && (rentals.error ? <QueryError error={rentals.error} /> : rentals.isLoading ? <div className="h-32 animate-pulse rounded-2xl bg-muted" /> : rentals.data?.length ? rentals.data.map((r) => (<article key={r.id} className={`${card} grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]`}>
                        <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className="font-mono">{r.application_code}</span><StatusBadge status={r.status} /></p>
                            <h2 className="mt-1 truncate text-lg font-semibold"><Link to="/property/$id" params={{ id: r.property_id }} className="hover:underline">{r.properties?.title ?? "Rental"}</Link></h2>
                            <p className="text-sm text-muted-foreground">Move in {formatDate(r.move_in)} · {r.duration_months} months · {r.occupants} {r.occupants === 1 ? "occupant" : "occupants"}</p>
                            <p className="mt-1 text-sm">Rent {inr(r.monthly_rent)} per month · Deposit {inr(r.security_deposit)}{r.maintenance ? ` · Maintenance ${inr(r.maintenance)}` : ""}</p>
                            <CustomerRentalAgreement rental={r} />
                            {r.owner_note && <p className="mt-2 rounded-lg bg-secondary p-2 text-sm">Owner: {r.owner_note}</p>}
                        </div>
                        {r.status === "pending" && (<Button variant="outline" className="self-start" onClick={() => {
                            if (window.confirm("Withdraw this application?"))
                                void act(() => api("/me/rentals/withdraw", "POST", { _application_id: r.id, _status: "withdrawn" }), "Application withdrawn");
                        }}>Withdraw</Button>)}
                    </article>)) : <EmptyState title={t("dash.empty")}>Your PG, room and flat applications appear here.{browse}</EmptyState>)}

                    {tab === "tickets" && (tickets.error ? <QueryError error={tickets.error} /> : tickets.isLoading ? <div className="h-32 animate-pulse rounded-2xl bg-muted" /> : tickets.data?.length ? tickets.data.map((k) => (<article key={k.id} className={card}>
                        <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className="font-mono">{k.ticket_code}</span><StatusBadge status={k.status} /><span className="capitalize">{k.category} · {k.priority} priority</span></p>
                        <h2 className="mt-1 text-lg font-semibold">{k.subject}</h2>
                        <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{k.message}</p>
                        {k.admin_reply && <p className="mt-3 rounded-lg bg-secondary p-3 text-sm">StayPlex: {k.admin_reply}</p>}
                    </article>)) : <EmptyState title={t("dash.empty")}>Tickets you open appear here.<Button asChild className="rounded-full"><Link to="/help">Open a ticket</Link></Button></EmptyState>)}
                </div>
            </div>
        </div>
    </>);
}
