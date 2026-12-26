import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, get } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function OwnerPaymentSettings({ property }) {

    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState(false);

    const qc = useQueryClient();

    const path =
        `/owner/properties/${property.id}/payment-settings`;

    const q = useQuery({
        queryKey: [path],
        queryFn: () => get(path),
        enabled: open && property.status === 'approved'
    });

    async function saveSettings(e) {

        e.preventDefault();

        if (saving) return;

        const formData = new FormData(e.currentTarget);

        setSaving(true);

        try {
            const r = await api(path, 'PUT', {
                upi_id: formData.get('upi_id'),
                payee_name: formData.get('payee_name')
            });

            if (r.error) {
                toast.error(r.error.message);
            } else {
                toast.success('Payment settings submitted for approval');

                await qc.invalidateQueries({
                    queryKey: [path]
                });
            }
        } finally {
            setSaving(false);
        }
    }

    if (property.status !== 'approved') return null;

    return (
        <div className="min-w-0">

            <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(!open)}
            >
                {open ? 'Close Payment Settings' : 'Payment Settings'}
            </Button>

            {open && (
                <div className="mt-4 rounded-xl border bg-background p-4">

                    <h3 className="mb-4 text-lg font-semibold">
                        UPI Payment Settings
                    </h3>

                    {q.isLoading ? (
                        <p>Loading...</p>
                    ) : q.error ? (
                        <p>{q.error.message}</p>
                    ) : (
                        <form
                            onSubmit={saveSettings}
                            className="space-y-4"
                        >

                            <label className="block text-sm">
                                Merchant UPI ID

                                <Input
                                    name="upi_id"
                                    placeholder="merchant@upi"
                                    defaultValue={q.data?.upi_id || ''}
                                    required
                                    maxLength={100}
                                    disabled={saving}
                                />
                            </label>

                            <label className="block text-sm">
                                Receiver Name

                                <Input
                                    name="payee_name"
                                    placeholder="Authorized merchant name"
                                    defaultValue={q.data?.payee_name || ''}
                                    required
                                    maxLength={80}
                                    disabled={saving}
                                />
                            </label>

                            <p className="text-sm">
                                Status: {q.data?.status || 'Not configured'}
                            </p>

                            {q.data?.admin_note && (
                                <p className="text-sm text-muted-foreground">
                                    Admin note: {q.data.admin_note}
                                </p>
                            )}

                            <Button type="submit" disabled={saving}>
    {saving
        ? 'Saving...'
        : q.data?.status === 'approved'
            ? 'Update UPI Details'
            : 'Submit for Approval'}
</Button>

                            <p className="text-xs text-muted-foreground">
                                Use only an authorized merchant UPI account
                                belonging to this property.
                                Online payments require admin approval.
                            </p>

                        </form>
                    )}

                </div>
            )}

        </div>
    );
}