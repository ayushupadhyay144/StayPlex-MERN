import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useUser } from '@/lib/app-state';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

function ProfileForm({ user }) {

    const qc = useQueryClient();

    const [name, setName] = useState(user.name || '');
    const [photo, setPhoto] = useState(null);
    const [busy, setBusy] = useState('');

    async function update(path, method, body, message) {

        try {

            const r = await api(path, method, body);

            if (r.error) {
                toast.error(r.error.message);
                return false;
            }

            await qc.cancelQueries({
                queryKey: ['session']
            });

            if (r.data) {
                qc.setQueryData(['session'], r.data);
            }

            await qc.invalidateQueries({
                queryKey: ['session']
            });

            toast.success(message);

            return true;

        } catch (error) {

            toast.error(error.message || 'Update failed');

            return false;
        }
    }


    async function saveName(e) {

        e.preventDefault();

        if (busy) return;

        setBusy('name');

        try {

            await update(
                '/me/profile',
                'PATCH',
                { name: name.trim() },
                'Profile updated successfully'
            );

        } finally {

            setBusy('');
        }
    }


    async function savePhoto(e) {

        e.preventDefault();

        if (busy || !photo) return;

        if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type)) {
            toast.error('Select a JPG, PNG or WebP image');
            return;
        }

        if (photo.size > 3 * 1024 * 1024) {
            toast.error('Photo must be smaller than 3 MB');
            return;
        }

        const form = e.currentTarget;

        const body = new FormData();

        body.append('avatar', photo);

        setBusy('photo');

        try {

            const ok = await update(
                '/me/profile/avatar',
                'POST',
                body,
                'Profile photo updated'
            );

            if (ok) {
                setPhoto(null);
                form.reset();
            }

        } finally {

            setBusy('');
        }
    }


    async function changePassword(e) {

        e.preventDefault();

        if (busy) return;

        const form = e.currentTarget;
        const data = new FormData(form);

        if (data.get('new') !== data.get('confirm')) {
            toast.error('New passwords do not match');
            return;
        }

        setBusy('password');

        try {

            const ok = await update(
                '/me/profile/password',
                'POST',
                {
                    current_password: data.get('current'),
                    new_password: data.get('new')
                },
                'Password changed successfully'
            );

            if (ok) form.reset();

        } finally {

            setBusy('');
        }
    }


    return (

        <div className="space-y-6">

            <section className="rounded-2xl border bg-card p-5">

                <h2 className="mb-5 text-xl font-semibold">
                    Profile Photo
                </h2>

                <div className="mb-5 flex items-center gap-4">

                    {user.avatar_url ? (

                        <img
                            src={user.avatar_url}
                            alt="Your profile"
                            className="size-24 rounded-full border object-cover"
                        />

                    ) : (

                        <div className="flex size-24 items-center justify-center rounded-full bg-primary text-3xl font-semibold text-primary-foreground">
                            {user.name?.charAt(0).toUpperCase() || 'U'}
                        </div>

                    )}

                    <div>
                        <h3 className="font-semibold">{user.name}</h3>

                        <p className="break-all text-sm text-muted-foreground">
                            {user.email}
                        </p>
                    </div>

                </div>

                <form onSubmit={savePhoto} className="space-y-3">

                    <Input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={e => setPhoto(e.target.files?.[0] || null)}
                        required
                    />

                    <p className="text-xs text-muted-foreground">
                        JPG, PNG or WebP. Maximum size: 3 MB.
                    </p>

                    <Button disabled={Boolean(busy) || !photo}>
                        {busy === 'photo' ? 'Uploading...' : 'Update Photo'}
                    </Button>

                </form>

            </section>


            <section className="rounded-2xl border bg-card p-5">

                <h2 className="mb-5 text-xl font-semibold">
                    Personal Information
                </h2>

                <form onSubmit={saveName} className="space-y-4">

                    <label className="block space-y-2 text-sm">
                        Full Name

                        <Input
                            value={name}
                            onChange={e => setName(e.target.value)}
                            maxLength={80}
                            autoComplete="name"
                            required
                        />
                    </label>

                    <label className="block space-y-2 text-sm">
                        Email Address

                        <Input value={user.email || ''} readOnly />
                    </label>

                    <label className="block space-y-2 text-sm">
                        Mobile Number

                        <Input value={user.phone || ''} readOnly />
                    </label>

                    <Button disabled={Boolean(busy) || !name.trim()}>
                        {busy === 'name' ? 'Saving...' : 'Save Changes'}
                    </Button>

                </form>

            </section>


            <section className="rounded-2xl border bg-card p-5">

                <h2 className="mb-5 text-xl font-semibold">
                    Change Password
                </h2>

                <form onSubmit={changePassword} className="space-y-4">

                    <label className="block space-y-2 text-sm">
                        Current Password

                        <Input
                            type="password"
                            name="current"
                            autoComplete="current-password"
                            required
                        />
                    </label>

                    <label className="block space-y-2 text-sm">
                        New Password

                        <Input
                            type="password"
                            name="new"
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={72}
                            required
                        />
                    </label>

                    <label className="block space-y-2 text-sm">
                        Confirm New Password

                        <Input
                            type="password"
                            name="confirm"
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={72}
                            required
                        />
                    </label>

                    <Button disabled={Boolean(busy)}>
                        {busy === 'password'
                            ? 'Updating...'
                            : 'Change Password'}
                    </Button>

                </form>

            </section>

        </div>
    );
}


export default function AccountProfile() {

    const { user, isPending } = useUser();

    if (isPending) {
        return <p>Loading profile...</p>;
    }

    if (!user) {
        return <p>Please sign in to manage your profile.</p>;
    }

    return <ProfileForm key={user.id} user={user} />;
}