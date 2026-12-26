import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AMENITIES } from '@/lib/catalog';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function PropertyEditor({ property }) {

    const qc = useQueryClient();

    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [form, setForm] = useState(null);

    function startEdit() {
        setForm({
            title: property.title,
            description: property.description,
            price: property.price,
            amenities: property.amenities ?? []
        });

        setOpen(true);
    }

    function toggleAmenity(key) {
        setForm(previous => ({
            ...previous,
            amenities: previous.amenities.includes(key)
                ? previous.amenities.filter(item => item !== key)
                : [...previous.amenities, key]
        }));
    }

    async function saveProperty(e) {
        e.preventDefault();
        setBusy(true);

        try {
            const r = await api(
                '/owner/properties/' + property.id,
                'PATCH',
                {
                    ...form,
                    price: Number(form.price)
                }
            );

            if (r.error) {
                toast.error(r.error.message);
            } else {
                toast.success('Property updated. Awaiting admin approval.');
                setOpen(false);
                await qc.invalidateQueries();
            }
        } finally {
            setBusy(false);
        }
    }

    if (!open) {
        return (
            <Button
                type="button"
                variant="outline"
                onClick={startEdit}
            >
                Edit Property
            </Button>
        );
    }

    return (
        <form
            onSubmit={saveProperty}
            className="mt-4 space-y-4 rounded-xl border p-4"
        >
            <h3 className="text-lg font-semibold">
                Edit Property
            </h3>

            <label className="block text-sm">
                Property Title
                <Input
                    required
                    maxLength={100}
                    value={form.title}
                    onChange={e => setForm({
                        ...form,
                        title: e.target.value
                    })}
                />
            </label>

            <label className="block text-sm">
                Description
                <textarea
                    required
                    maxLength={2000}
                    rows={4}
                    className="w-full rounded-lg border bg-background p-3"
                    value={form.description}
                    onChange={e => setForm({
                        ...form,
                        description: e.target.value
                    })}
                />
            </label>

            <label className="block text-sm">
                Price (₹)
                <Input
                    type="number"
                    min={100}
                    max={10000000}
                    required
                    value={form.price}
                    onChange={e => setForm({
                        ...form,
                        price: e.target.value
                    })}
                />
            </label>

            <h4 className="font-medium">Amenities</h4>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">

                {AMENITIES.map(amenity => (
                    <label
                        key={amenity.key}
                        className="flex items-center gap-2 text-sm"
                    >
                        <input
                            type="checkbox"
                            checked={form.amenities.includes(amenity.key)}
                            onChange={() => toggleAmenity(amenity.key)}
                        />

                        {amenity.label}
                    </label>
                ))}

            </div>

            <div className="flex flex-wrap gap-2">

                <Button type="submit" disabled={busy}>
                    {busy ? 'Saving...' : 'Save Changes'}
                </Button>

                <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setOpen(false)}
                >
                    Cancel
                </Button>

            </div>
        </form>
    );
}
export function PropertyVisibility({ property }) {

    const qc = useQueryClient();
    const [busy, setBusy] = useState(false);

    const archived = property.status === 'archived';

    async function changeVisibility() {

        const message = archived
            ? 'Restore this property for admin approval?'
            : 'Hide this property from public listings?';

        if (!window.confirm(message)) return;

        setBusy(true);

        try {
            const r = await api(
                '/owner/properties/' + property.id + '/visibility',
                'PATCH',
                {
                    active: archived
                }
            );

            if (r.error) {
                toast.error(r.error.message);
            } else {
                toast.success(
                    archived
                        ? 'Property restored for approval'
                        : 'Property archived successfully'
                );

                await qc.invalidateQueries();
            }

        } finally {
            setBusy(false);
        }
    }

    return (
        <Button
            type="button"
            variant={archived ? 'outline' : 'destructive'}
            disabled={busy}
            onClick={changeVisibility}
        >
            {busy
                ? 'Please wait...'
                : archived
                    ? 'Restore Property'
                    : 'Archive Property'}
        </Button>
    );
}