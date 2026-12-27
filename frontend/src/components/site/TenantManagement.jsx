import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, get } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import OwnerRentOnlinePayment from './OwnerRentOnlinePayment';
const inr = amount =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(amount);

function RentForm({ tenant, period }) {

    const qc = useQueryClient();
    const [saving, setSaving] = useState(false);

    async function submit(e) {

        e.preventDefault();

        if (saving) return;

        const form = e.currentTarget;
        const data = new FormData(form);

        setSaving(true);

        try {

            const r = await api(
                `/owner/tenants/${tenant.id}/payments`,
                'POST',
                {
                    period_index: period.period_index,

                    amount_paise: Math.round(
                        Number(data.get('amount')) * 100
                    ),

                    method: data.get('method'),

                    payment_reference:
                        data.get('reference') || undefined,

                    verification_note: data.get('note'),

                    verified:
                        data.get('verified') === 'on'
                }
            );

            if (r.error) {
                toast.error(r.error.message);
            } else {
                toast.success('Rent payment recorded');

                form.reset();

                await qc.invalidateQueries({
                    queryKey: ['owner-tenants']
                });
            }

        } finally {
            setSaving(false);
        }
    }

    return (
        <details className="mt-3 rounded-lg border p-3">

            <summary className="cursor-pointer text-sm font-medium">
                Record Rent Payment
            </summary>

            <form
                onSubmit={submit}
                className="mt-3 space-y-3"
            >

                <Input
                    type="number"
                    name="amount"
                    min="0.01"
                    step="0.01"
                    placeholder="Actual received amount in INR"
                    required
                />

                <select
                    name="method"
                    className="w-full rounded-lg border bg-background p-2 text-sm"
                >
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">
                        Bank Transfer
                    </option>
                </select>

                <Input
                    name="reference"
                    placeholder="Transaction reference, if applicable"
                    maxLength={100}
                />

                <Input
                    name="note"
                    placeholder="Verification note"
                    required
                    maxLength={500}
                />

                <label className="flex items-start gap-2 text-sm">
                    <input
                        type="checkbox"
                        name="verified"
                        required
                    />
                    I confirm that the actual rent payment
                    has been received and verified.
                </label>

                <Button
                    type="submit"
                    disabled={saving}
                >
                    {saving ? 'Saving...' : 'Verify Rent Payment'}
                </Button>

            </form>

        </details>
    );
}

export default function TenantManagement() {
    const q = useQuery({
        queryKey: ['owner-tenants'],
        queryFn: () => get('/owner/tenants'),
        refetchInterval: 15000
    });

    return (
        <section className="my-8">

            <h2 className="mb-4 text-xl font-semibold">
                Tenant Management
            </h2>

            {q.isLoading && <p>Loading tenants...</p>}

            {q.error && <p>{q.error.message}</p>}

            {!q.isLoading && !q.error && !q.data?.length && (
                <p className="text-muted-foreground">
                    No accepted rental agreements yet.
                </p>
            )}

            <div className="space-y-4">

                {q.data?.map(tenant => (

                    <article
                        key={tenant.id}
                        className="rounded-2xl border bg-card p-4"
                    >

                        <div className="flex flex-wrap items-center justify-between gap-2">

                            <h3 className="text-lg font-semibold">
                                {tenant.tenant_name}
                            </h3>

                            <span className="rounded-full bg-secondary px-3 py-1 text-xs capitalize">
                                {tenant.tenancy_status}
                            </span>

                        </div>

                        <p className="text-sm text-muted-foreground">
                            {tenant.property_title}
                        </p>

                        <p className="mt-2 text-sm">
                            Agreement: {tenant.agreement_code}
                        </p>

                        <p className="text-sm">
                            {tenant.move_in} to {tenant.end_date}
                        </p>

                        <p className="mt-2 font-medium">
                            Monthly rent: {inr(tenant.monthly_rent)}
                        </p>

                        <p className="text-sm">
                            Maintenance: {inr(tenant.maintenance)}
                        </p>

                        <h4 className="mb-3 mt-5 font-semibold">
                            Monthly Rent Schedule
                        </h4>

                        <div className="grid gap-3 md:grid-cols-2">

                            {tenant.schedule.map(period => (

                                <div
                                    key={period.period_index}
                                    className="rounded-xl border p-3"
                                >

                                    <div className="flex flex-wrap items-center justify-between gap-2">

                                        <p className="font-medium">
                                            Month {period.period_index + 1}
                                        </p>

                                        <span className={`text-sm font-medium capitalize ${period.status === 'paid'
                                            ? 'text-green-600'
                                            : period.status === 'overdue'
                                                ? 'text-red-600'
                                                : 'text-muted-foreground'
                                            }`}>
                                            {period.status}
                                        </span>

                                    </div>

                                    <p className="mt-2 text-sm">
                                        Due: {period.due_date}
                                    </p>

                                    <p className="font-semibold">
                                        {inr(period.amount_paise / 100)}
                                    </p>

                                    {period.status === 'paid' ? (

                                        <div className="mt-2 space-y-2">

                                            <p className="break-all text-xs">
                                                Receipt: {period.receipt_code}
                                            </p>

                                            <Button asChild size="sm" variant="outline">
                                                <a
                                                    href={`/api/me/tenancies/${tenant.id}/payments/${period.period_index}/receipt`}
                                                    download
                                                >
                                                    Download Rent Receipt
                                                </a>
                                            </Button>

                                        </div>

                                    ) : (

                                        <>
                                            <OwnerRentOnlinePayment
                                                tenant={tenant}
                                                period={period}
                                            />

                                            {(
                                                !period.online_payment ||
                                                period.online_payment.status === 'cancelled'
                                            ) && (
                                                    <RentForm
                                                        tenant={tenant}
                                                        period={period}
                                                    />
                                                )}
                                        </>

                                    )}

                                </div>

                            ))}

                        </div>

                    </article>

                ))}

            </div>

        </section>
    );
}