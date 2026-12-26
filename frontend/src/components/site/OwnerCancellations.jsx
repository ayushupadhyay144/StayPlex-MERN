import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, get } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

function CancellationCard({ request }) {

    const [note, setNote] = useState('');
    const [checked, setChecked] = useState(false);
    const [busy, setBusy] = useState(false);

    const [reference, setReference] = useState('');
    const [amount, setAmount] = useState('');

    const qc = useQueryClient();

    const path = `/owner/cancellations/${request.id}`;

    async function action(url, body) {

        if (busy) return;

        setBusy(true);

        try {

            const r = await api(url, 'POST', body);

            if (r.error) {
                toast.error(r.error.message);
            } else {
                toast.success('Request updated successfully');
                await qc.invalidateQueries();
            }

        } finally {
            setBusy(false);
        }
    }

    function review(status) {

        if (!note.trim()) {
            toast.error('Please enter a note');
            return;
        }

        if (status === 'approved' && !checked) {
            toast.error('Verify payment and cancellation terms first');
            return;
        }

        action(path, {
            status,
            note,
            settlement_checked: checked
        });
    }

    function completeRefund() {

        if (!checked) {
            toast.error('Confirm the actual refund first');
            return;
        }

        if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
            toast.error('Enter a valid refund amount');
            return;
        }

        const refundedPaise = Math.round(Number(amount) * 100);

        if (refundedPaise !== request.refund_amount_paise) {
            toast.error('Refund amount does not match');
            return;
        }

        action(path + '/refund', {
            refund_reference: reference,
            refunded_paise: refundedPaise,
            verified: true
        });
    }

    return (
        <div className="space-y-3 rounded-xl border bg-card p-4">

            <h3 className="font-semibold">
                Booking: {request.booking?.booking_code}
            </h3>

            <p className="text-sm">
                Customer: {request.booking?.guest_name}
            </p>

            <p className="text-sm">
                Reason: {request.reason}
            </p>

            <p className="text-sm">
                Payment Status: {request.payment?.status.replaceAll('_', ' ')}
            </p>

            <p className="font-semibold">
                Cancellation Status: {request.status.replaceAll('_', ' ')}
            </p>

            {request.status === 'pending' && (

                <div className="space-y-3 border-t pt-3">

                    <Input
                        placeholder="Enter cancellation decision note"
                        value={note}
                        maxLength={500}
                        onChange={e => setNote(e.target.value)}
                    />

                    <label className="flex items-start gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={checked}
                            onChange={e => setChecked(e.target.checked)}
                        />

                        I have checked the actual payment
                        and cancellation policy.
                    </label>

                    <div className="flex flex-wrap gap-2">

                        <Button
                            disabled={
                                busy ||
                                !checked ||
                                request.payment?.status === 'submitted'
                            }
                            onClick={() => review('approved')}
                        >
                            Approve Cancellation
                        </Button>

                        <Button
                            variant="outline"
                            disabled={busy}
                            onClick={() => review('rejected')}
                        >
                            Reject
                        </Button>

                    </div>

                </div>

            )}

            {request.status === 'refund_pending' && (

                <div className="space-y-3 border-t pt-3">

                    <p className="font-semibold">
                        Refund Due: ₹{
                            (request.refund_amount_paise / 100)
                                .toLocaleString('en-IN')
                        }
                    </p>

                    <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Actual refunded amount"
                        value={amount}
                        onChange={e => setAmount(e.target.value)}
                    />

                    <Input
                        placeholder="Refund transaction reference"
                        value={reference}
                        maxLength={100}
                        onChange={e => setReference(e.target.value)}
                    />

                    <label className="flex items-start gap-2 text-sm">

                        <input
                            type="checkbox"
                            checked={checked}
                            onChange={e => setChecked(e.target.checked)}
                        />

                        I confirm that the actual refund
                        has been transferred to the customer.

                    </label>

                    <Button
                        disabled={busy || !checked || !reference.trim()}
                        onClick={completeRefund}
                    >
                        Complete Refund
                    </Button>

                </div>

            )}

            {request.refund_reference && (
                <p className="break-all text-sm">
                    Refund Reference: {request.refund_reference}
                </p>
            )}

            {request.owner_note && (
                <p className="text-sm text-muted-foreground">
                    Owner Note: {request.owner_note}
                </p>
            )}

        </div>
    );
}

export default function OwnerCancellations() {

    const q = useQuery({
        queryKey: ['owner-cancellations'],
        queryFn: () => get('/owner/cancellations')
    });

    return (
        <section className="my-8">

            <h2 className="mb-4 text-xl font-semibold">
                Cancellation & Refund Management
            </h2>

            {q.isLoading ? (
                <p>Loading requests...</p>
            ) : q.error ? (
                <p>{q.error.message}</p>
            ) : !q.data?.length ? (
                <p className="text-muted-foreground">
                    No cancellation requests yet.
                </p>
            ) : (
                <div className="grid gap-4 lg:grid-cols-2">

                    {q.data.map(request => (
                        <CancellationCard
                            key={`${request.id}:${request.status}`}
                            request={request}
                        />
                    ))}

                </div>
            )}

        </section>
    );
}