import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, get } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function OwnerRentalAgreement({ rental }) {

    const [open, setOpen] = useState(false);
    const [terms, setTerms] = useState('');
    const [busy, setBusy] = useState(false);

    const path = `/owner/rentals/${rental.id}/agreement`;

    const q = useQuery({
        queryKey: [path],
        queryFn: () => get(path),
        enabled: open && rental.status === 'approved',
        refetchInterval: open ? 15000 : false
    });

    const agreement = q.data;

    async function createAgreement(e) {

        e.preventDefault();

        if (busy || !terms.trim()) return;

        setBusy(true);

        try {

            const r = await api(path, 'POST', {
                terms: terms.trim()
            });

            if (r.error) {
                toast.error(r.error.message);
            } else {

                toast.success('Rental agreement draft created');

                setTerms('');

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
                type="button"
                variant="outline"
                onClick={() => setOpen(!open)}
            >
                {open ? 'Close Agreement' : 'Rental Agreement'}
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
                    ) : agreement ? (

                        <div className="space-y-2 text-sm">

                            <p className="break-all">
                                Agreement ID: {agreement.agreement_code}
                            </p>

                            <p>Tenant: {agreement.tenant_name}</p>

                            <p>Property: {agreement.property_title}</p>

                            <p>Monthly Rent: ₹{agreement.monthly_rent}</p>

                            <p>Security Deposit: ₹{agreement.security_deposit}</p>

                            <p>Maintenance: ₹{agreement.maintenance}</p>

                            <p>Duration: {agreement.duration_months} months</p>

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

                            <p className="whitespace-pre-wrap break-words rounded-lg bg-muted p-3">
                                {agreement.terms}
                            </p>

                        </div>

                    ) : (

                        <form
                            onSubmit={createAgreement}
                            className="space-y-3"
                        >

                            <p className="text-sm">
                                Tenant: {rental.applicant_name}
                            </p>

                            <p className="text-sm">
                                Monthly Rent: ₹{rental.monthly_rent}
                            </p>

                            <p className="text-sm">
                                Security Deposit: ₹{rental.security_deposit}
                            </p>

                            <label className="block text-sm">
                                Additional Rental Terms

                                <textarea
                                    className="mt-2 min-h-36 w-full rounded-lg border bg-background p-3"
                                    placeholder="Enter agreed rent due date, maintenance responsibilities, house rules and other rental terms..."
                                    value={terms}
                                    onChange={e => setTerms(e.target.value)}
                                    maxLength={3000}
                                    required
                                />

                            </label>

                            <Button type="submit" disabled={busy}>
                                {busy
                                    ? 'Creating...'
                                    : 'Create Agreement Draft'}
                            </Button>

                        </form>

                    )}

                    <p className="text-xs text-muted-foreground">
                        This document is a rental terms draft for review.
                        Formal signing and applicable legal requirements
                        must be completed separately.
                    </p>

                </div>

            )}

        </div>
    );
}
