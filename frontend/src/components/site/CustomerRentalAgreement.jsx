import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, get } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function CustomerRentalAgreement({ rental }) {

    const [open, setOpen] = useState(false);
    const [acknowledged, setAcknowledged] = useState(false);
    const [busy, setBusy] = useState(false);

    const path = `/me/rentals/${rental.id}/agreement`;

    const q = useQuery({
        queryKey: [path],
        queryFn: () => get(path),
        enabled: open && rental.status === 'approved'
    });

    const agreement = q.data;

    async function respond(status) {

        if (busy) return;

        if (status === 'accepted' && !acknowledged) {
            toast.error('Please acknowledge the terms first');
            return;
        }

        setBusy(true);

        try {

            const r = await api(
                path + '/respond',
                'POST',
                {
                    status,
                    acknowledged
                }
            );

            if (r.error) {
                toast.error(r.error.message);
            } else {

                toast.success('Agreement ' + status);

                await q.refetch();

            }

        } finally {
            setBusy(false);
        }
    }

    if (rental.status !== 'approved') return null;

    return (
        <div className="mt-3 space-y-3">

            <Button
                variant="outline"
                type="button"
                onClick={() => setOpen(!open)}
            >
                {open ? 'Close Agreement' : 'Review Rental Agreement'}
            </Button>

            {open && (

                <div className="space-y-3 rounded-xl border bg-card p-4">

                    <h3 className="text-lg font-semibold">
                        Rental Agreement Draft
                    </h3>

                    {q.isLoading ? (

                        <p>Loading...</p>

                    ) : q.error ? (

                        <p>{q.error.message}</p>

                    ) : !agreement ? (

                        <p>
                            Owner has not created your agreement yet.
                        </p>

                    ) : (

                        <>

                            <p className="text-sm">
                                Owner: {agreement.owner_name}
                            </p>

                            <p className="text-sm">
                                Tenant: {agreement.tenant_name}
                            </p>

                            <p className="text-sm">
                                Property: {agreement.property_title}
                            </p>

                            <p className="text-sm">
                                Address: {agreement.property_address}
                            </p>

                            <p>
                                Monthly Rent: ₹{agreement.monthly_rent}
                            </p>

                            <p>
                                Security Deposit: ₹{agreement.security_deposit}
                            </p>

                            <p>
                                Maintenance: ₹{agreement.maintenance}
                            </p>

                            <p>Move-in: {agreement.move_in}</p>

                            <p>
                                Duration: {agreement.duration_months} months
                            </p>

                            <h4 className="font-semibold">
                                Rental Terms
                            </h4>

                            <p className="whitespace-pre-wrap break-words rounded-lg bg-muted p-3 text-sm">
                                {agreement.terms}
                            </p>

                            <p className="font-semibold">
                                Status: {agreement.status}
                            </p>

                            {agreement.status === 'accepted' && (
    <Button
        asChild
        variant="outline"
        className="w-full"
    >
        <a href={`/api/me/rentals/${rental.id}/agreement/pdf`}>
            Download Rental Agreement (PDF)
        </a>
    </Button>
)}

                            {agreement.status === 'draft' && (

                                <>

                                    <label className="flex items-start gap-2 text-sm">

                                        <input
                                            type="checkbox"
                                            checked={acknowledged}
                                            onChange={e =>
                                                setAcknowledged(e.target.checked)
                                            }
                                        />

                                        I have reviewed these proposed
                                        rental terms and understand that
                                        formal signing is separate.

                                    </label>

                                    <div className="flex flex-wrap gap-2">

                                        <Button
                                            disabled={busy || !acknowledged}
                                            onClick={() => respond('accepted')}
                                        >
                                            Accept Terms
                                        </Button>

                                        <Button
                                            variant="outline"
                                            disabled={busy}
                                            onClick={() => respond('declined')}
                                        >
                                            Decline
                                        </Button>

                                    </div>

                                </>

                            )}

                            <p className="text-xs text-muted-foreground">
                                Acceptance records your response to the
                                proposed terms. This is not a verified
                                electronic signature or executed lease.
                            </p>

                        </>

                    )}

                </div>

            )}

        </div>
    );
}