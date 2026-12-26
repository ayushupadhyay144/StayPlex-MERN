import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { get } from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Users } from 'lucide-react';

export default function AdminUsers() {

    const [input, setInput] = useState('');
    const [search, setSearch] = useState('');
    const [role, setRole] = useState('all');
    const [page, setPage] = useState(1);

    const q = useQuery({
        queryKey: ['admin-users', search, role, page],

        queryFn: () => get(
            '/admin/users?' +
            new URLSearchParams({
                search,
                role,
                page: String(page)
            }).toString()
        )
    });

    function handleSearch(e) {
        e.preventDefault();
        setPage(1);
        setSearch(input.trim());
    }

    return (
        <section className="my-8 rounded-2xl border bg-card p-4 sm:p-6">

            <div className="mb-5 flex items-center gap-2">

                <Users className="text-primary" />

                <h2 className="text-xl font-semibold">
                    User Management
                </h2>

            </div>

            <form
                onSubmit={handleSearch}
                className="mb-5 flex flex-col gap-3 sm:flex-row"
            >

                <Input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Search by name or email"
                    maxLength={80}
                    className="min-w-0 flex-1"
                />

                <select
                    value={role}
                    onChange={e => {
                        setRole(e.target.value);
                        setPage(1);
                    }}
                    className="rounded-lg border bg-background px-3 py-2 text-sm"
                >
                    <option value="all">All Roles</option>
                    <option value="customer">Customers</option>
                    <option value="owner">Owners</option>
                    <option value="admin">Admins</option>
                </select>

                <Button type="submit">
                    <Search size={16} />
                    Search
                </Button>

            </form>

            {q.isLoading && <p>Loading users...</p>}

            {q.error && <p>{q.error.message}</p>}

            {q.data && (

                <>

                    <p className="mb-3 text-sm text-muted-foreground">
                        {q.data.total} registered users found
                    </p>

                    <div className="overflow-x-auto">

                        <table className="w-full min-w-[600px] text-left text-sm">

                            <thead className="border-b bg-secondary">

                                <tr>
                                    <th className="p-3">Name</th>
                                    <th className="p-3">Email</th>
                                    <th className="p-3">Roles</th>
                                    <th className="p-3">Joined</th>
                                </tr>

                            </thead>

                            <tbody>

                                {q.data.users.map(user => (

                                    <tr
                                        key={user.id}
                                        className="border-b transition hover:bg-accent/50"
                                    >

                                        <td className="p-3 font-medium">
                                            {user.name}
                                        </td>

                                        <td className="p-3">
                                            {user.email}
                                        </td>

                                        <td className="p-3">

                                            <div className="flex flex-wrap gap-1">

                                                {user.roles?.map(role => (

                                                    <span
                                                        key={role}
                                                        className={`rounded-full px-2 py-1 text-xs capitalize ${
                                                            role === 'admin'
                                                                ? 'bg-primary text-primary-foreground'
                                                                : 'bg-secondary'
                                                        }`}
                                                    >
                                                        {role}
                                                    </span>

                                                ))}

                                            </div>

                                        </td>

                                        <td className="whitespace-nowrap p-3">

                                            {user.created_at
                                                ? new Date(user.created_at)
                                                    .toLocaleDateString('en-IN')
                                                : '—'}

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                    {!q.data.users.length && (
                        <p className="py-8 text-center text-muted-foreground">
                            No users found.
                        </p>
                    )}

                    <div className="mt-5 flex items-center justify-between gap-2">

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page <= 1 || q.isFetching}
                            onClick={() => setPage(p => p - 1)}
                        >
                            Previous
                        </Button>

                        <span className="text-sm text-muted-foreground">
                            {page} / {q.data.totalPages}
                        </span>

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={
                                page >= q.data.totalPages ||
                                q.isFetching
                            }
                            onClick={() => setPage(p => p + 1)}
                        >
                            Next
                        </Button>

                    </div>

                </>

            )}

        </section>
    );
}