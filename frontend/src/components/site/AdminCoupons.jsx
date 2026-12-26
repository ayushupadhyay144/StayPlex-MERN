import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, get } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { TicketPercent } from 'lucide-react';

export default function AdminCoupons() {

    const qc = useQueryClient();
    const [saving, setSaving] = useState(false);

    const q = useQuery({
        queryKey: ['admin-coupons'],
        queryFn: () => get('/admin/coupons')
    });

    async function createCoupon(e) {

        e.preventDefault();

        if (saving) return;

        const form = e.currentTarget;
        const data = new FormData(form);

        setSaving(true);

        try {

            const maximum = data.get('max_discount');

            const r = await api('/admin/coupons', 'POST', {

                code: data.get('code'),
                description: data.get('description'),

                discount_type: data.get('discount_type'),
                value: Number(data.get('value')),
                min_amount: Number(data.get('min_amount')),

                max_discount: maximum
                    ? Number(maximum)
                    : undefined,

                first_booking_only:
                    data.get('first_booking_only') === 'on',

                expiry_date: data.get('expiry_date')

            });

            if (r.error) {
                toast.error(r.error.message);
            } else {
                toast.success('Coupon created successfully');
                form.reset();
                await qc.invalidateQueries();
            }

        } finally {
            setSaving(false);
        }
    }

    async function toggleCoupon(coupon) {

        const action = coupon.active
            ? 'Deactivate'
            : 'Activate';

        if (!window.confirm(
            `${action} coupon ${coupon.code}?`
        )) return;

        const r = await api(
            `/admin/coupons/${coupon.id}`,
            'PATCH',
            { active: !coupon.active }
        );

        if (r.error) {
            toast.error(r.error.message);
        } else {
            toast.success('Coupon updated');
            await qc.invalidateQueries();
        }
    }

    return (
        <section className="my-8 rounded-2xl border bg-card p-4 sm:p-6">

            <div className="mb-5 flex items-center gap-2">

                <TicketPercent className="text-primary" />

                <h2 className="text-xl font-semibold">
                    Coupon & Offer Management
                </h2>

            </div>

            <form
                onSubmit={createCoupon}
                className="grid gap-4 md:grid-cols-2"
            >

                <label className="text-sm">
                    Coupon Code
                    <Input
                        name="code"
                        placeholder="STAY10"
                        required
                        minLength={3}
                        maxLength={20}
                    />
                </label>

                <label className="text-sm">
                    Offer Description
                    <Input
                        name="description"
                        placeholder="Save 10% on your hotel booking"
                        required
                        maxLength={200}
                    />
                </label>

                <label className="text-sm">
                    Discount Type
                    <select
                        name="discount_type"
                        className="mt-1 w-full rounded-lg border bg-background p-2"
                    >
                        <option value="percent">
                            Percentage (%)
                        </option>

                        <option value="flat">
                            Fixed Amount (INR)
                        </option>
                    </select>
                </label>

                <label className="text-sm">
                    Discount Value
                    <Input
                        name="value"
                        type="number"
                        min="1"
                        step="1"
                        required
                    />
                </label>

                <label className="text-sm">
                    Minimum Booking Amount (₹)
                    <Input
                        name="min_amount"
                        type="number"
                        min="1"
                        required
                    />
                </label>

                <label className="text-sm">
                    Maximum Discount (₹)
                    <Input
                        name="max_discount"
                        type="number"
                        min="1"
                        placeholder="Optional"
                    />
                </label>

                <label className="text-sm">
                    Expiry Date
                    <Input
                        name="expiry_date"
                        type="date"
                        required
                    />
                </label>

                <label className="flex items-center gap-2 text-sm">

                    <input
                        type="checkbox"
                        name="first_booking_only"
                    />

                    First booking only

                </label>

                <div className="md:col-span-2">

                    <Button
                        type="submit"
                        disabled={saving}
                    >
                        {saving
                            ? 'Creating...'
                            : 'Create Coupon'}
                    </Button>

                </div>

            </form>

            <h3 className="mb-4 mt-8 text-lg font-semibold">
                Existing Coupons
            </h3>

            {q.isLoading && <p>Loading coupons...</p>}

            {q.error && <p>{q.error.message}</p>}

            {!q.isLoading && !q.error && !q.data?.length && (
                <p className="text-sm text-muted-foreground">
                    No coupons created yet.
                </p>
            )}

            <div className="grid gap-3 md:grid-cols-2">

                {q.data?.map(coupon => {

                    const expired =
                        new Date(coupon.expires_at) <= new Date();

                    return (
                        <article
                            key={coupon.id}
                            className="rounded-xl border p-4"
                        >

                            <div className="flex flex-wrap items-center justify-between gap-2">

                                <span className="rounded-lg bg-primary/10 px-3 py-1 font-mono font-bold text-primary">
                                    {coupon.code}
                                </span>

                                <span className="text-sm">

                                    {expired
                                        ? 'Expired'
                                        : coupon.active
                                            ? 'Active'
                                            : 'Inactive'}

                                </span>

                            </div>

                            <h4 className="mt-3 text-xl font-bold">

                                {coupon.discount_type === 'percent'
                                    ? `${coupon.value}% OFF`
                                    : `₹${coupon.value} OFF`}

                            </h4>

                            <p className="mt-1 text-sm">
                                {coupon.description}
                            </p>

                            <p className="mt-2 text-xs text-muted-foreground">
                                Minimum booking: ₹{coupon.min_amount}
                            </p>

                            {coupon.max_discount && (
                                <p className="text-xs text-muted-foreground">
                                    Maximum discount: ₹{coupon.max_discount}
                                </p>
                            )}

                            <p className="text-xs text-muted-foreground">
                                Valid until: {
                                    new Date(coupon.expires_at)
                                        .toLocaleDateString('en-IN', {
                                            timeZone: 'Asia/Kolkata'
                                        })
                                }
                            </p>

                            {coupon.first_booking_only && (
                                <p className="text-xs text-muted-foreground">
                                    First booking only
                                </p>
                            )}

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="mt-4"
                                disabled={expired && !coupon.active}
                                onClick={() => toggleCoupon(coupon)}
                            >

                                {coupon.active
                                    ? 'Deactivate'
                                    : 'Activate'}

                            </Button>

                        </article>
                    );
                })}

            </div>

        </section>
    );
}