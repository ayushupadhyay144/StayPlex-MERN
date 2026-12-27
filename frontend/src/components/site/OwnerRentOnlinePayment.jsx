import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function OwnerRentOnlinePayment({
    tenant,
    period
}) {

    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [received, setReceived] = useState(false);
    const [notReceived, setNotReceived] = useState(false);
    const [busy, setBusy] = useState(false);

    const qc = useQueryClient();

    const request = period.online_payment;

    if (!request || period.status === 'paid') {
        return null;
    }

    const path =
        `/owner/tenants/${tenant.id}/payments/${period.period_index}`;

    async function review(action) {

        if (busy) return;

        if (!note.trim()) {
            toast.error('Enter verification note');
            return;
        }

        let body;
        let endpoint;

        if (action === 'verify') {

            const amountPaise = Math.round(
                Number(amount) * 100
            );

            if (
                !received ||
                !Number.isSafeInteger(amountPaise) ||
                amountPaise !== period.amount_paise
            ) {
                toast.error(
                    'Confirm the actual received rent amount'
                );
                return;
            }

            endpoint = `${path}/verify`;

            body = {
                amount_paise: amountPaise,
                verification_note: note.trim(),
                verified: true
            };

        } else {

            if (!notReceived) {
                toast.error(
                    'Confirm that payment was not received'
                );
                return;
            }

            if (!window.confirm(
                'Have you checked your account and confirmed that no payment was received?'
            )) return;

            endpoint = `${path}/resolve`;

            body = {
                status: action,
                verification_note: note.trim(),
                no_payment_received: true
            };
        }

        setBusy(true);

        try {

            const r = await api(
                endpoint,
                'POST',
                body
            );

            if (r.error) {

                toast.error(r.error.message);

            } else {

                toast.success(
                    action === 'verify'
                        ? 'Rent payment verified'
                        : 'Payment request ' + action
                );

                setAmount('');
                setNote('');
                setReceived(false);
                setNotReceived(false);

                await Promise.all([

                    qc.invalidateQueries({
                        queryKey: ['owner-tenants']
                    }),

                    qc.invalidateQueries({
                        queryKey: ['customer-tenancies']
                    })

                ]);
            }

        } catch (error) {

            toast.error(error.message);

        } finally {

            setBusy(false);

        }
    }

    return (

        <div className="mt-3 space-y-3 rounded-xl border p-3">

            <h4 className="font-semibold">
                Online Rent Payment
            </h4>

            <p className="text-sm capitalize">
                Status: {request.status.replaceAll('_', ' ')}
            </p>

            <p className="font-medium">
                ₹{(request.amount_paise / 100).toFixed(2)}
            </p>

            <p className="break-all text-sm">
                Receiver UPI: {request.recipient_upi}
            </p>

            {request.utr && (
                <p className="break-all text-sm">
                    Customer UTR: {request.utr}
                </p>
            )}

            {request.verification_note && (
                <p className="text-sm">
                    Note: {request.verification_note}
                </p>
            )}

            {request.status === 'submitted' && (

                <>

                    <Input
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="Actual amount received in INR"
                        value={amount}
                        disabled={busy}
                        onChange={e => setAmount(e.target.value)}
                    />

                    <label className="flex items-start gap-2 text-sm">

                        <input
                            type="checkbox"
                            checked={received}
                            disabled={busy}
                            onChange={e => {
                                setReceived(e.target.checked);
                                if (e.target.checked) {
                                    setNotReceived(false);
                                }
                            }}
                        />

                        I confirm that the actual payment
                        has been received and verified.

                    </label>

                </>
            )}

            {[
                'awaiting_payment',
                'submitted',
                'rejected'
            ].includes(request.status) && (

                <>

                    <Input
                        placeholder="Enter verification note"
                        value={note}
                        maxLength={500}
                        disabled={busy}
                        onChange={e => setNote(e.target.value)}
                    />

                    <label className="flex items-start gap-2 text-sm">

                        <input
                            type="checkbox"
                            checked={notReceived}
                            disabled={busy}
                            onChange={e => {
                                setNotReceived(e.target.checked);
                                if (e.target.checked) {
                                    setReceived(false);
                                }
                            }}
                        />

                        I have checked the account and
                        confirmed that no payment was received.

                    </label>

                    <div className="flex flex-wrap gap-2">

                        {request.status === 'submitted' && (

                            <>

                                <Button
                                    type="button"
                                    disabled={busy || !received}
                                    onClick={() => review('verify')}
                                >
                                    Verify Payment
                                </Button>

                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={busy || !notReceived}
                                    onClick={() => review('rejected')}
                                >
                                    Reject Payment
                                </Button>

                            </>
                        )}

                        {[
                            'awaiting_payment',
                            'rejected'
                        ].includes(request.status) && (

                            <Button
                                type="button"
                                variant="outline"
                                disabled={busy || !notReceived}
                                onClick={() => review('cancelled')}
                            >
                                Cancel Unpaid Request
                            </Button>

                        )}

                    </div>

                </>
            )}

        </div>
    );
}