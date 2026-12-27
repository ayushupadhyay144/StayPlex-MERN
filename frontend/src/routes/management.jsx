import AdminCoupons from '@/components/site/AdminCoupons';
import AdminUsers from '@/components/site/AdminUsers';
import AdminOverview from '@/components/site/AdminOverview';
import TenantManagement from '@/components/site/TenantManagement';
import OwnerRentalAgreement from '@/components/site/OwnerRentalAgreement';
import OwnerCancellations from '@/components/site/OwnerCancellations';
import OwnerPayments from '@/components/site/OwnerPayments';
import AdminPaymentSettings from '@/components/site/AdminPaymentSettings';
import OwnerPaymentSettings from '@/components/site/OwnerPaymentSettings';
import PropertyEditor, {
    PropertyVisibility
} from '@/components/site/PropertyEditor';
import { AMENITIES } from '@/lib/catalog';
import DashboardSidebar from '@/components/site/DashboardSidebar';
import PropertyPhotos from '@/components/site/PropertyPhotos';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useUser } from '@/lib/app-state';
import { get, api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/site/PageHeader';
import { toast } from 'sonner';
const fields = { title: 'Property title', description: 'Description', category: 'Category (hotel, pg, flat, room...)', city: 'City', state: 'State', locality: 'Locality', pincode: 'PIN code', address: 'Address', price: 'Price ₹ per night/month', security_deposit: 'Deposit ₹', maintenance: 'Maintenance ₹', total_units: 'Available units', max_guests: 'Guests per unit', lat: 'Latitude', lng: 'Longitude' };
const numeric = ['price', 'security_deposit', 'maintenance', 'total_units', 'max_guests', 'lat', 'lng'];
function Guard({ role, children }) {

    const { user, isPending } = useUser();

    if (isPending) {
        return <p>Loading...</p>;
    }

    if (!user?.roles?.includes(role)) {
        return (
            <div className="container-page py-20">
                Access restricted.
                <Link to="/sign-in" className="underline">
                    Sign in
                </Link>
            </div>
        );
    }

    return (
        <div className="container-page grid grid-cols-1 gap-6 py-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">

            <DashboardSidebar />

            <div className="min-w-0">
                {children}
            </div>

        </div>
    );
}
function Records({ path, title, actions, render }) { const q = useQuery({ queryKey: [path], queryFn: () => get(path) }); return <section className="my-8"><h2 className="mb-4 text-xl font-semibold">{title}</h2>{q.error ? <p>{q.error.message}</p> : q.isLoading ? <p>Loading…</p> : !q.data?.length ? <p className="text-muted-foreground">No records yet.</p> : q.data.map(r => <article key={r.id} className="mb-3 rounded-xl border bg-card p-4"><h3 className="font-semibold">{r.title || r.full_name || r.subject}</h3><p className="text-sm text-muted-foreground">{r.city || r.category} · {r.status}</p><p className="my-2 text-sm">{r.ownership_details || r.description || r.message}</p>{render?.(r)}{actions?.(r)}</article>)}</section> }
export function Admin() { return <Guard role="admin"><AdminPanel /></Guard> }


function AdminPanel() { const qc = useQueryClient(); async function action(path, body) { const r = await api(path, 'POST', body); if (r.error) toast.error(r.error.message); else { toast.success('Updated'); qc.invalidateQueries() } } return <><PageHeader eyebrow="Administration" title="StayPlex admin" /><div className="container-page py-8"><AdminOverview/><AdminUsers /><AdminCoupons /><AdminPaymentSettings /><Records path="/admin/applications" title="Owner applications" actions={r => r.status === 'pending' && <div className="flex gap-2"><Button onClick={() => action('/admin/applications/' + r.id, { status: 'approved' })}>Approve</Button><Button variant="outline" onClick={() => action('/admin/applications/' + r.id, { status: 'rejected' })}>Reject</Button></div>} /><Records path="/admin/properties" title="Pending listings" actions={r => <div className="flex gap-2"><Button onClick={() => action('/admin/properties/' + r.id, { status: 'approved' })}>Approve</Button><Button variant="outline" onClick={() => action('/admin/properties/' + r.id, { status: 'rejected' })}>Reject</Button></div>} /><Records path="/admin/tickets" title="Support tickets" actions={r => <Button variant="outline" onClick={() => { const reply = window.prompt('Reply to customer'); if (reply?.trim()) action('/admin/tickets/' + r.id, { status: 'resolved', admin_reply: reply }) }}>Reply and resolve</Button>} /></div></> }
export function Owner() { return <Guard role="owner"><OwnerPanel /></Guard> }
function OwnerPanel() {

    const [photos, setPhotos] = useState([]);

    const qc = useQueryClient(); const [form, setForm] = useState({ category: 'hotel', security_deposit: '0', maintenance: '0', total_units: '1', max_guests: '2' }); const q = useQuery({ queryKey: ['owner-requests'], queryFn: () => get('/owner/requests') });
    const [submitting, setSubmitting] = useState(false);

    async function submit(e) {
        e.preventDefault();

        if (submitting) return;

        if (photos.length === 0) {
            toast.error('Please select at least one photo.');
            return;
        }

        setSubmitting(true);

        try {
            const body = new FormData();

            Object.entries(form).forEach(([key, value]) => {
                body.append(key, value);
            });

            photos.forEach(photo => {
                body.append('images', photo);
            });

            const r = await api(
                '/owner/properties',
                'POST',
                body
            );

            if (r.error) {
                toast.error(r.error.message);
            } else {
                toast.success('Property submitted for review');
                setPhotos([]);
                qc.invalidateQueries();
            }
        } finally {
            setSubmitting(false);
        }
    }
    const [bookingBusy, setBookingBusy] = useState(null);

    async function decideBooking(booking, status) {

        if (bookingBusy) return;

        const message = status === 'confirmed'
            ? 'Confirm this booking?'
            : 'Reject this booking?';

        if (!window.confirm(message)) return;

        setBookingBusy(booking.id);

        try {
            const r = await api(
                '/owner/bookings/' + booking.id,
                'PATCH',
                { status }
            );

            if (r.error) {
                toast.error(r.error.message);
            } else {
                toast.success(
                    status === 'confirmed'
                        ? 'Booking confirmed successfully'
                        : 'Booking rejected'
                );

                await qc.invalidateQueries();
            }

        } finally {
            setBookingBusy(null);
        }
    }
    async function decide(r, status) { const v = await api('/owner/rentals/' + r.id, 'POST', { status }); if (v.error) toast.error(v.error.message); else qc.invalidateQueries() }
    return (
        <>
            <PageHeader
                eyebrow="Owner dashboard"
                title="Manage your properties"
            />

            <div className="container-page py-8">

                <form
                    onSubmit={submit}
                    className="rounded-2xl border bg-card p-5"
                >
                    <h2 className="mb-4 text-xl font-semibold">
                        Add property
                    </h2>

                    <div className="grid gap-4 md:grid-cols-2">
                        {Object.entries(fields).map(([k, label]) => (
                            <label key={k} className="text-sm">
                                {label}

                                {k === 'category' ? (

                                    <select
                                        required
                                        value={form[k] ?? ''}
                                        onChange={e => setForm({
                                            ...form,
                                            [k]: e.target.value
                                        })}
                                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                                    >
                                        <option value="hotel">Hotel</option>
                                        <option value="resort">Resort</option>
                                        <option value="homestay">Homestay</option>
                                        <option value="guest_house">Guest House</option>
                                        <option value="villa">Villa</option>
                                        <option value="service_apartment">Service Apartment</option>
                                        <option value="pg">PG</option>
                                        <option value="room">Room</option>
                                        <option value="shared_room">Shared Room</option>
                                        <option value="flat">Flat / Apartment</option>
                                        <option value="hostel">Hostel</option>
                                        <option value="house">Independent House</option>
                                    </select>

                                ) : (

                                    <Input
                                        required
                                        type={numeric.includes(k) ? 'number' : 'text'}
                                        step={['lat', 'lng'].includes(k) ? 'any' : undefined}
                                        value={form[k] ?? ''}
                                        onChange={e => setForm({
                                            ...form,
                                            [k]: e.target.value
                                        })}
                                    />

                                )}
                            </label>
                        ))}
                    </div>
                    <fieldset className="my-6 rounded-xl border p-4">

                        <legend className="px-2 font-semibold">
                            Property Amenities
                        </legend>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">

                            {AMENITIES.map(amenity => (
                                <label
                                    key={amenity.key}
                                    className="flex items-center gap-2 text-sm"
                                >
                                    <input
                                        type="checkbox"
                                        checked={(form.amenities ?? '')
                                            .split(',')
                                            .includes(amenity.key)}
                                        onChange={() => {
                                            setForm(previous => {
                                                const selected = (previous.amenities ?? '')
                                                    .split(',')
                                                    .filter(Boolean);

                                                const updated = selected.includes(amenity.key)
                                                    ? selected.filter(item => item !== amenity.key)
                                                    : [...selected, amenity.key];

                                                return {
                                                    ...previous,
                                                    amenities: updated.join(',')
                                                };
                                            });
                                        }}
                                        className="size-4 accent-green-600"
                                    />

                                    {amenity.label}
                                </label>
                            ))}

                        </div>

                    </fieldset>
                    <PropertyPhotos
                        files={photos}
                        onChange={setPhotos}
                    />

                    <Button
                        className="mt-4"
                        type="submit"
                        disabled={submitting}
                    >
                        {submitting
                            ? 'Uploading photos...'
                            : 'Submit for approval'}
                    </Button>

                    <p className="mt-3 text-xs text-muted-foreground">
                        Manage your listings, photos and property details. Updates may require admin approval.
                    </p>
                </form>

                <Records
                    path="/owner/properties"
                    title="Your listings"
                    actions={property => (
                        <div className="mt-3 flex flex-wrap items-start gap-2">

                            {property.status !== 'archived' && (
                                <PropertyEditor property={property} />
                            )}

                            <PropertyVisibility property={property} />

                            <OwnerPaymentSettings property={property} />
                            

                        </div>
                    )}
                />

                <h2 className="text-xl font-semibold">
                    Booking requests
                </h2>

                {q.error && <p>{q.error.message}</p>}

                {q.data?.bookings?.map(r => (
                    <div
                        key={r.id}
                        className="my-3 space-y-2 rounded-xl border bg-card p-4"
                    >
                        <h3 className="font-semibold">
                            {r.guest_name}
                        </h3>

                        <p className="text-sm text-muted-foreground">
                            Booking ID: {r.booking_code}
                        </p>

                        <p className="text-sm">
                            {r.check_in} to {r.check_out}
                        </p>

                        <p className="text-sm">
                            Rooms: {r.rooms} · Guests: {r.guests}
                        </p>

                        <p className="font-medium">
                            Total: ₹{r.total}
                        </p>

                        <p className="text-sm capitalize">
                            Status: {r.status}
                        </p>

                        {r.status === 'requested' && (
                            <div className="flex flex-wrap gap-2">

                                <Button
                                    disabled={!!bookingBusy}
                                    onClick={() => decideBooking(r, 'confirmed')}
                                >
                                    Confirm Booking
                                </Button>

                                <Button
                                    variant="destructive"
                                    disabled={!!bookingBusy}
                                    onClick={() => decideBooking(r, 'rejected')}
                                >
                                    Reject Booking
                                </Button>

                            </div>
                        )}
                    </div>
                ))}

                <p className="text-sm text-muted-foreground">
                  Bookings require owner confirmation. Customers can pay online via approved UPI settings or pay at the property.
                </p>

                <OwnerPayments />

                <OwnerCancellations />

                <TenantManagement />
                
                <h2 className="mt-6 text-xl font-semibold">
                    Rental applications
                </h2>

                {q.data?.rentals?.map(r => (
                    <div
                        key={r.id}
                        className="my-2 rounded-xl border p-4"
                    >
                        <p>
                            {r.application_code} · {r.move_in} ·
                            {r.status}

                            
                        </p>
                        <OwnerRentalAgreement rental={r} />

                        {r.status === 'pending' && (
                            <div className="mt-2 flex gap-2">

                                <Button
                                    onClick={() => decide(r, 'approved')}
                                >
                                    Approve
                                </Button>

                                <Button
                                    variant="outline"
                                    onClick={() => decide(r, 'rejected')}
                                >
                                    Reject
                                </Button>

                            </div>
                        )}
                    </div>
                ))}

            </div>
        </>
    );
}