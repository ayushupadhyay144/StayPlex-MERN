import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, get } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

function PaymentReview({ setting }) {

    const [note, setNote] = useState('');
    const [verified, setVerified] = useState(false);
    const [busy, setBusy] = useState(false);

    const qc = useQueryClient();

    const testUpi = setting.upi_id.toLowerCase().endsWith('@invalid');

    async function review(status) {

        if (busy) return;

        if (!note.trim()) {
            toast.error('Please enter an admin note');
            return;
        }

        if (status === 'approved' && (!verified || testUpi)) {
            toast.error('Valid merchant verification required');
            return;
        }

        setBusy(true);

        try {

            const r = await api(
                '/admin/payment-settings/' + setting.id,
                'POST',
                {
                    status,
                    admin_note: note,
                    upi_id: setting.upi_id,
                    payee_name: setting.payee_name,
                    verified
                }
            );

            if (r.error) {
                toast.error(r.error.message);
            } else {

                toast.success('Payment settings ' + status);

                qc.invalidateQueries({
                    queryKey: ['admin-payment-settings']
                });
            }

        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="mb-4 space-y-3 rounded-xl border bg-card p-4">

            <h3 className="font-semibold">
                {setting.property?.title || 'Property'}
            </h3>

            <p className="text-sm">
                City: {setting.property?.city}
            </p>

            <p className="break-all text-sm">
                UPI ID: {setting.upi_id}
            </p>

            <p className="text-sm">
                Receiver: {setting.payee_name}
            </p>

            <p className="text-sm text-amber-600">
                Status: Pending
            </p>

            <Input
                placeholder="Enter admin note"
                value={note}
                maxLength={500}
                onChange={e => setNote(e.target.value)}
            />

            <label className="flex items-start gap-2 text-sm">

                <input
                    type="checkbox"
                    checked={verified}
                    disabled={testUpi || busy}
                    onChange={e => setVerified(e.target.checked)}
                />

                I have verified the merchant identity,
                UPI ownership and property payment authorization.

            </label>

            {testUpi && (
                <p className="text-sm text-red-600">
                    Invalid test UPI ID. Approval is disabled.
                </p>
            )}

            <div className="flex flex-wrap gap-2">

                <Button
                    disabled={busy || !verified || testUpi}
                    onClick={() => review('approved')}
                >
                    Approve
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
    );
}

export default function AdminPaymentSettings() {

    const q = useQuery({
        queryKey: ['admin-payment-settings'],
        queryFn: () => get('/admin/payment-settings')
    });

    return (
        <section className="my-8">

            <h2 className="mb-4 text-xl font-semibold">
                Payment Settings Approvals
            </h2>

            {q.isLoading ? (
                <p>Loading...</p>
            ) : q.error ? (
                <p>{q.error.message}</p>
            ) : !q.data?.length ? (
                <p className="text-muted-foreground">
                    No pending payment settings.
                </p>
            ) : (
                q.data.map(setting => (
                    <PaymentReview
                        key={`${setting.id}:${setting.upi_id}:${setting.payee_name}`}
                        setting={setting}
                    />
                ))
            )}

        </section>
    );
}