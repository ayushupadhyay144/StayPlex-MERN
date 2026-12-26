import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, get } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

function PaymentCard({ payment }) {

    const [verified, setVerified] = useState(false);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);

    const qc = useQueryClient();

    const canReview =
        (payment.method === 'upi' && payment.status === 'submitted') ||
        (payment.method === 'offline' && payment.status === 'awaiting_payment');

    async function review(status) {

        if (busy) return;

        if (!note.trim()) {
            toast.error('Please enter a verification note');
            return;
        }

        const body = {
            status,
            note,
            verified
        };

        if (status === 'paid') {

            if (!verified) {
                toast.error('Verify actual payment first');
                return;
            }

            if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
                toast.error('Enter a valid received amount');
                return;
            }

            const receivedPaise = Math.round(Number(amount) * 100);

            if (receivedPaise !== payment.amount_paise) {
                toast.error('Received amount does not match');
                return;
            }

            body.received_paise = receivedPaise;
        }

        setBusy(true);

        try {

            const r = await api(
                `/owner/payments/${payment.id}/verify`,
                'POST',
                body
            );

            if (r.error) {
                toast.error(r.error.message);
            } else {
                toast.success('Payment status updated');

                qc.invalidateQueries({
                    queryKey: ['owner-payments']
                });
            }

        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="space-y-3 rounded-xl border bg-card p-4">

            <h3 className="text-lg font-semibold">
                {payment.property?.title || 'Property'}
            </h3>

            <p className="text-sm">
                Booking ID: {payment.booking?.booking_code}
            </p>

            <p className="text-sm">
                Guest: {payment.booking?.guest_name}
            </p>

            <p className="text-xl font-bold">
                ₹{(payment.amount_paise / 100).toLocaleString('en-IN')}
            </p>

            <p className="text-sm">
                Method: {payment.method === 'upi'
                    ? 'Online UPI'
                    : 'Pay at Property'}
            </p>

            <p className="text-sm font-semibold">
                Status: {payment.status.replaceAll('_', ' ')}
            </p>

            {payment.utr && (
                <p className="break-all text-sm">
                    UPI Reference: {payment.utr}
                </p>
            )}

            {payment.receipt_code && (
                <p className="break-all text-sm text-green-600">
                    Receipt: {payment.receipt_code}
                </p>
            )}

            {canReview && (
                <div className="space-y-3 border-t pt-4">

                    <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Actual received amount in INR"
                        value={amount}
                        onChange={e => setAmount(e.target.value)}
                    />

                    <Input
                        placeholder="Verification note"
                        maxLength={500}
                        value={note}
                        onChange={e => setNote(e.target.value)}
                    />

                    <label className="flex items-start gap-2 text-sm">

                        <input
                            type="checkbox"
                            checked={verified}
                            onChange={e => setVerified(e.target.checked)}
                        />

                        I confirm that the actual payment
                        has been received and verified.

                    </label>

                    <div className="flex flex-wrap gap-2">

                        <Button
                            disabled={busy || !verified}
                            onClick={() => review('paid')}
                        >
                            Verify Payment
                        </Button>

                        {payment.method === 'upi' && (
                            <Button
                                variant="outline"
                                disabled={busy}
                                onClick={() => review('rejected')}
                            >
                                Reject Payment
                            </Button>
                        )}

                    </div>

                </div>
            )}

            {payment.verification_note && (
                <p className="text-sm text-muted-foreground">
                    Note: {payment.verification_note}
                </p>
            )}

        </div>
    );
}

export default function OwnerPayments() {

    const q = useQuery({
        queryKey: ['owner-payments'],
        queryFn: () => get('/owner/payments')
    });

    return (
        <section className="my-8">

            <h2 className="mb-4 text-xl font-semibold">
                Payment Management
            </h2>

            {q.isLoading ? (
                <p>Loading payments...</p>
            ) : q.error ? (
                <p>{q.error.message}</p>
            ) : !q.data?.length ? (
                <p className="text-muted-foreground">
                    No payment records yet.
                </p>
            ) : (
                <div className="grid gap-4 lg:grid-cols-2">

                    {q.data.map(payment => (
                        <PaymentCard
                            key={payment.id}
                            payment={payment}
                        />
                    ))}

                </div>
            )}

        </section>
    );
}