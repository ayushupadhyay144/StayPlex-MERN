import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, get } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function BookingPayment({ booking }) {

    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [utr, setUtr] = useState('');

    const qc = useQueryClient();

    const path = `/me/bookings/${booking.id}/payment`;

    const q = useQuery({
        queryKey: [path],
        queryFn: () => get(path),
        enabled: open && booking.status === 'confirmed',
        refetchInterval: open ? 10000 : false
    });

    const payment = q.data?.payment;

    async function chooseMethod(method) {

        if (busy) return;

        const confirmed = window.confirm(
            'Confirm payment method? Contact support if you need to change it.'
        );

        if (!confirmed) return;

        setBusy(true);

        try {

            const r = await api(path, 'POST', { method });

            if (r.error) {
                toast.error(r.error.message);
            } else {
                toast.success('Payment method selected');
                await qc.invalidateQueries();
            }

        } finally {
            setBusy(false);
        }
    }

    async function submitReference(e) {

        e.preventDefault();

        if (busy) return;

        setBusy(true);

        try {

            const r = await api(
                path + '/submit',
                'POST',
                { utr }
            );

            if (r.error) {
                toast.error(r.error.message);
            } else {
                toast.success('Payment submitted for verification');
                setUtr('');
                await qc.invalidateQueries();
            }

        } finally {
            setBusy(false);
        }
    }

    if (booking.status !== 'confirmed') return null;

    return (
        <div className="mt-3 min-w-0">

            <Button
                type="button"
                onClick={() => setOpen(!open)}
            >
                {open ? 'Close Payment' : 'Payment Options'}
            </Button>

            {open && (
                <div className="mt-3 space-y-4 rounded-xl border bg-card p-4">

                    <h3 className="text-lg font-semibold">
                        Payment Details
                    </h3>

                    <p className="text-xl font-bold">
                        ₹{(
                            payment
                                ? payment.amount_paise / 100
                                : booking.total
                        ).toLocaleString('en-IN')}
                    </p>

                    {q.isLoading ? (
                        <p>Loading payment details...</p>
                    ) : q.error ? (
                        <p className="text-sm text-red-600">
                            {q.error.message}
                        </p>
                    ) : !payment ? (

                        <div className="space-y-3">

                            <Button
                                className="w-full"
                                disabled={busy || !q.data?.online_available}
                                onClick={() => chooseMethod('upi')}
                            >
                                Pay Online via UPI
                            </Button>

                            {!q.data?.online_available && (
                                <p className="text-xs text-muted-foreground">
                                    Online payment is not enabled
                                    for this property.
                                </p>
                            )}

                            <Button
                                variant="outline"
                                className="w-full"
                                disabled={busy || !q.data?.offline_available}
                                onClick={() => chooseMethod('offline')}
                            >
                                Pay at Property
                            </Button>

                        </div>

                    ) : (

                        <div className="space-y-4">

                            <p className="text-sm">
                                Payment Method: {payment.method === 'upi'
                                    ? 'Online UPI'
                                    : 'Pay at Property'}
                            </p>

                            <p className="text-sm font-semibold">
                                Payment Status: {payment.status.replaceAll('_', ' ')}
                            </p>

                            {payment.method === 'offline' &&
                                payment.status === 'awaiting_payment' && (
                                    <p className="text-sm">
                                        Please pay the authorized property
                                        owner at the property.
                                    </p>
                                )}

                            {payment.method === 'upi' &&
                                payment.status === 'awaiting_payment' && (

                                    <div className="space-y-3">

                                        {q.data?.qr ? (
                                            <>

                                                <p className="text-sm">
                                                    Receiver: {payment.recipient_name}
                                                </p>

                                                <img
                                                    src={q.data.qr}
                                                    alt="UPI payment QR code"
                                                    className="mx-auto w-60 max-w-full rounded-xl bg-white p-2"
                                                />

                                                <Button
                                                    asChild
                                                    variant="outline"
                                                    className="w-full"
                                                >
                                                    <a href={q.data.upi_url}>
                                                        Open UPI App
                                                    </a>
                                                </Button>

                                                <p className="text-xs text-muted-foreground">
                                                    Verify the receiver and amount
                                                    in your UPI app before paying.
                                                    Do not pay twice.
                                                </p>

                                            </>
                                        ) : (
                                            <p className="text-sm text-red-600">
                                                QR unavailable. Do not initiate
                                                another payment.
                                            </p>
                                        )}

                                        <form
                                            onSubmit={submitReference}
                                            className="space-y-3"
                                        >

                                            <label className="block text-sm">
                                                UPI Transaction Reference

                                                <Input
                                                    value={utr}
                                                    onChange={e => setUtr(e.target.value)}
                                                    placeholder="Enter 12-digit reference"
                                                    inputMode="numeric"
                                                    maxLength={12}
                                                    pattern="[0-9]{12}"
                                                    required
                                                />
                                            </label>

                                            <Button
                                                type="submit"
                                                disabled={busy}
                                                className="w-full"
                                            >
                                                Submit Payment Reference
                                            </Button>

                                        </form>
                                    </div>
                                )}

                            {payment.status === 'submitted' && (
                                <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                                    Payment submitted. Waiting for owner verification.
                                    Do not pay again.
                                </p>
                            )}

                            {payment.status === 'paid' && (
                                <>
                                    <p className="rounded-lg bg-green-50 p-3 text-sm font-semibold text-green-700">
                                        Payment verified successfully!
                                    </p>

                                    <Button
                                        asChild
                                        variant="outline"
                                        className="w-full"
                                    >
                                        <a href={`/api/me/bookings/${booking.id}/receipt`}>
                                            Download Payment Receipt (PDF)
                                        </a>
                                    </Button>
                                </>
                            )}

                            {payment.verification_note && (
                                <p className="text-sm">
                                    Note: {payment.verification_note}
                                </p>
                            )}

                        </div>
                    )}

                </div>
            )}

        </div>
    );
}