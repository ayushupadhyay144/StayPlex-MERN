import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, get } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function BookingCancellation({ booking }) {

    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState('');
    const [busy, setBusy] = useState(false);

    const qc = useQueryClient();

    const path = `/me/bookings/${booking.id}/cancellation`;

    const q = useQuery({
        queryKey: [path],
        queryFn: () => get(path),
        enabled: !!booking.payment_locked,
        refetchInterval: booking.payment_locked ? 15000 : false
    });

    const request = q.data;

    async function submit(e) {

        e.preventDefault();

        if (busy) return;

        if (!reason.trim()) {
            toast.error('Please enter cancellation reason');
            return;
        }

        setBusy(true);

        try {

            const r = await api(path, 'POST', { reason });

            if (r.error) {
                toast.error(r.error.message);
            } else {
                toast.success('Cancellation request submitted');
                setReason('');
                setOpen(false);
                await qc.invalidateQueries();
            }

        } finally {
            setBusy(false);
        }
    }

    if (!booking.payment_locked) return null;

    if (q.isLoading) return <p>Loading cancellation details...</p>;

    if (q.error) return <p>{q.error.message}</p>;

    return (
        <div className="mt-3 space-y-3">

            {request ? (

                <div className="space-y-2 rounded-xl border bg-card p-4">

                    <h3 className="font-semibold">
                        Cancellation & Refund
                    </h3>

                    <p className="text-sm">
                        Status: {request.status.replaceAll('_', ' ')}
                    </p>

                    <p className="text-sm">
                        Reason: {request.reason}
                    </p>

                    {request.owner_note && (
                        <p className="text-sm">
                            Owner note: {request.owner_note}
                        </p>
                    )}

                    {request.refund_amount_paise > 0 && (
                        <p className="font-semibold">
                            Refund Amount: ₹{(
                                request.refund_amount_paise / 100
                            ).toLocaleString('en-IN')}
                        </p>
                    )}

                    {request.refund_reference && (
                        <p className="break-all text-sm">
                            Refund Reference: {request.refund_reference}
                        </p>
                    )}

                    {request.status === 'refund_pending' && (
                        <p className="text-sm text-amber-600">
                            Waiting for the owner to complete your refund.
                        </p>
                    )}

                    {request.status === 'refunded' && (
                        <p className="font-semibold text-green-600">
                            Refund completed and recorded.
                        </p>
                    )}

                </div>

            ) : booking.status === 'confirmed' &&
                booking.check_in > new Date().toISOString().slice(0, 10) && (

                <>

                    <Button
                        variant="outline"
                        onClick={() => setOpen(!open)}
                    >
                        {open ? 'Close' : 'Request Cancellation'}
                    </Button>

                    {open && (

                        <form
                            onSubmit={submit}
                            className="space-y-3 rounded-xl border p-4"
                        >

                            <label className="block text-sm">
                                Reason for cancellation
                            </label>

                            <textarea
                                className="min-h-24 w-full rounded-lg border bg-background p-3 text-sm"
                                placeholder="Enter your reason..."
                                value={reason}
                                onChange={e => setReason(e.target.value)}
                                maxLength={1000}
                                required
                            />

                            <Button type="submit" disabled={busy}>
                                {busy
                                    ? 'Submitting...'
                                    : 'Submit Request'}
                            </Button>

                        </form>

                    )}

                </>

            )}

        </div>
    );
}