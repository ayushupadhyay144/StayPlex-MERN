import { useQuery } from '@tanstack/react-query';
import { get } from '@/lib/api';
import RentOnlinePayment from './RentOnlinePayment';

const inr = amount =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(amount);

export default function CustomerTenantManagement() {

    const q = useQuery({
        queryKey: ['customer-tenancies'],
        queryFn: () => get('/me/tenancies'),
        refetchInterval: 15000
    });

    return (
        <section className="my-8">

            <h2 className="mb-4 text-xl font-semibold">
                My Rent Payments
            </h2>

            {q.isLoading && <p>Loading rent details...</p>}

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

                        <h3 className="text-lg font-semibold">
                            {tenant.property_title}
                        </h3>

                        <p className="text-sm text-muted-foreground">
                            Agreement: {tenant.agreement_code}
                        </p>

                        <p className="mt-2 text-sm">
                            Tenancy: {tenant.move_in} to {tenant.end_date}
                        </p>

                        <p className="text-sm capitalize">
                            Status: {tenant.tenancy_status}
                        </p>

                        <p className="mt-2 font-semibold">
                            Monthly rent: {inr(tenant.monthly_rent)}
                        </p>

                        <p className="text-sm">
                            Maintenance: {inr(tenant.maintenance)}
                        </p>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">

                            {tenant.schedule.map(period => (

                                <div
                                    key={period.period_index}
                                    className="rounded-xl border p-3"
                                >

                                    <div className="flex flex-wrap justify-between gap-2">

                                        <h4 className="font-medium">
                                            Month {period.period_index + 1}
                                        </h4>

                                        <span className={`text-sm capitalize ${period.status === 'paid'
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

                                    <p className="text-lg font-semibold">
                                        {inr(period.amount_paise / 100)}
                                    </p>
                                    {period.status !== 'paid' && (
                                        <RentOnlinePayment
                                            tenant={tenant}
                                            period={period}
                                        />
                                    )}

                                    {period.status === 'paid' && (

                                        <div className="mt-2 text-sm">

                                            <p>
                                                Method: {period.method}
                                            </p>

                                            <p className="break-all">
                                                Receipt: {period.receipt_code}
                                            </p>

                                            <a
                                                href={`/api/me/tenancies/${tenant.id}/payments/${period.period_index}/receipt`}
                                                download
                                                className="mt-3 inline-flex rounded-lg border px-3 py-2 text-sm font-medium hover:bg-accent"
                                            >
                                                Download Rent Receipt
                                            </a>

                                        </div>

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