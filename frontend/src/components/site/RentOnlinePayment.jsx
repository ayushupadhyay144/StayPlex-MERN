import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function RentOnlinePayment({ tenant, period }) {

    const [qrData, setQrData] = useState(null);
    const [utr, setUtr] = useState('');
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(false);

    const qc = useQueryClient();

    const path =
        `/me/tenancies/${tenant.id}/payments/${period.period_index}`;

    const request = period.online_payment;

    const status = request?.status || 'not_started';

    const submitted =
        status === 'submitted' ||
        (
            sent &&
            ['not_started', 'awaiting_payment'].includes(status)
        );

    async function generateQR() {

        if (busy) return;

        setBusy(true);

        try {

            const r = await api(
                `${path}/upi`,
                'POST',
                {}
            );

            if (r.error) {
                toast.error(r.error.message);
                return;
            }

            const data = r.data ?? r;

            if (!data.qr || !data.upiUrl) {
                throw new Error('Unable to load payment QR');
            }

            setQrData(data);

            await qc.invalidateQueries({
                queryKey: ['customer-tenancies']
            });

        } catch (error) {

            toast.error(error.message);

        } finally {

            setBusy(false);

        }
    }

    async function submitReference(e) {

        e.preventDefault();

        if (busy || submitted) return;

        if (!/^\d{12}$/.test(utr.trim())) {
            toast.error('Enter a valid 12-digit UPI reference');
            return;
        }

        setBusy(true);

        try {

            const r = await api(
                `${path}/submit`,
                'POST',
                {
                    utr: utr.trim()
                }
            );

            if (r.error) {
                toast.error(r.error.message);
                return;
            }

            setSent(true);
            setQrData(null);

            toast.success(
                'Payment reference submitted successfully'
            );

            await qc.invalidateQueries({
                queryKey: ['customer-tenancies']
            });

        } catch (error) {

            toast.error(error.message);

        } finally {

            setBusy(false);

        }
    }

    if (period.status === 'paid') return null;

    if (submitted) {

        return (
            <div className="mt-3 rounded-lg border p-3">

                <p className="font-medium text-amber-600">
                    Payment Submitted
                </p>

                <p className="mt-1 text-sm">
                    Waiting for owner verification.
                    Do not pay again.
                </p>

                {request?.utr && (
                    <p className="mt-2 break-all text-sm">
                        UTR: {request.utr}
                    </p>
                )}

            </div>
        );
    }

    if (['rejected', 'cancelled', 'verified'].includes(status)) {

        return (
            <div className="mt-3 rounded-lg border p-3">

                <p className="text-sm capitalize">
                    Payment status: {status}
                </p>

                {request?.verification_note && (
                    <p className="mt-2 text-sm">
                        {request.verification_note}
                    </p>
                )}

                <p className="mt-2 text-sm">
                    Contact the owner before making another payment.
                </p>

            </div>
        );
    }

    return (
        <div className="mt-3 space-y-3">

            {!qrData ? (

                <Button
                    type="button"
                    disabled={busy}
                    onClick={generateQR}
                    className="w-full"
                >
                    {busy ? 'Loading...' : 'Pay Online (UPI)'}
                </Button>

            ) : (

                <div className="space-y-3 rounded-xl border p-3">

                    <h4 className="font-semibold">
                        Monthly Rent Payment
                    </h4>

                    <p className="text-xl font-bold">
                        ₹{(qrData.amount_paise / 100).toFixed(2)}
                    </p>

                    <p className="text-sm">
                        Receiver: {qrData.recipient_name}
                    </p>

                    <p className="break-all text-sm">
                        UPI ID: {qrData.recipient_upi}
                    </p>

                    <img
                        src={qrData.qr}
                        alt="Monthly rent UPI payment QR"
                        className="mx-auto w-48 max-w-full rounded-lg bg-white"
                    />

                    <Button asChild className="w-full">
                        <a href={qrData.upiUrl}>
                            Open UPI App
                        </a>
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => setQrData(null)}
                    >
                        Close QR
                    </Button>

                </div>
            )}

            {(qrData || status === 'awaiting_payment') && (

                <form
                    onSubmit={submitReference}
                    className="space-y-3"
                >

                    <p className="text-xs text-muted-foreground">
                        Verify the receiver and amount in your
                        UPI app before paying. Do not pay twice.
                    </p>

                    <Input
                        placeholder="Enter 12-digit UTR"
                        value={utr}
                        inputMode="numeric"
                        maxLength={12}
                        pattern="[0-9]{12}"
                        required
                        disabled={busy}
                        onChange={e => setUtr(e.target.value)}
                    />

                    <Button
                        type="submit"
                        disabled={busy}
                        variant="outline"
                        className="w-full"
                    >
                        Submit Payment Reference
                    </Button>

                </form>
            )}

        </div>
    );
}