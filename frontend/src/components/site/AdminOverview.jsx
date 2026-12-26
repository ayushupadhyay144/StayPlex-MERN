import { useQuery } from '@tanstack/react-query';
import { get } from '@/lib/api';

import {
    Users,
    UserCheck,
    Building2,
    CalendarCheck,
    Clock,
    FileText,
    Wallet,
    Receipt,
    RotateCcw,
    LifeBuoy
} from 'lucide-react';

const inr = paise =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(paise / 100);

export default function AdminOverview() {

    const q = useQuery({
        queryKey: ['admin-overview'],
        queryFn: () => get('/admin/overview'),
        refetchInterval: 30000
    });

    if (q.isLoading) {
        return (
            <p className="my-6">
                Loading dashboard statistics...
            </p>
        );
    }

    if (q.error) {
        return <p>{q.error.message}</p>;
    }

    if (!q.data) return null;

    const d = q.data;

    const cards = [
        {
            title: 'Total Users',
            value: d.users,
            icon: Users
        },
        {
            title: 'Property Owners',
            value: d.owners,
            icon: UserCheck
        },
        {
            title: 'Total Properties',
            value: d.properties,
            detail: `${d.approvedProperties} approved`,
            icon: Building2
        },
        {
            title: 'Pending Properties',
            value: d.pendingProperties,
            icon: Clock
        },
        {
            title: 'Total Bookings',
            value: d.bookings,
            detail: `${d.confirmedBookings} confirmed`,
            icon: CalendarCheck
        },
        {
            title: 'Pending Bookings',
            value: d.pendingBookings,
            icon: Clock
        },
        {
            title: 'Rental Applications',
            value: d.rentals,
            icon: FileText
        },
        {
            title: 'Accepted Agreements',
            value: d.acceptedAgreements,
            icon: FileText
        },
        {
            title: 'Verified Booking Payments',
            value: inr(d.bookingPaymentPaise),
            icon: Wallet
        },
        {
            title: 'Verified Rent Payments',
            value: inr(d.rentPaymentPaise),
            icon: Receipt
        },
        {
            title: 'Pending Refunds',
            value: d.pendingRefunds,
            icon: RotateCcw
        },
        {
            title: 'Open Support Tickets',
            value: d.openTickets,
            icon: LifeBuoy
        }
    ];

    return (
        <section className="mb-8">

            <h2 className="mb-4 text-xl font-semibold">
                Platform Overview
            </h2>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">

                {cards.map(card => {

                    const Icon = card.icon;

                    return (
                        <article
                            key={card.title}
                            className="min-w-0 rounded-2xl border bg-card p-4 shadow-sm transition hover:shadow-md"
                        >

                            <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <Icon size={20} />
                            </div>

                            <p className="text-sm text-muted-foreground">
                                {card.title}
                            </p>

                            <h3 className="mt-1 break-words text-xl font-bold sm:text-2xl">
                                {card.value}
                            </h3>

                            {card.detail && (
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {card.detail}
                                </p>
                            )}

                        </article>
                    );
                })}

            </div>

        </section>
    );
}