
import { Link, useLocation } from 'react-router-dom';
import { useUser } from '@/lib/app-state';

export default function DashboardSidebar() {

    const { user } = useUser();
    const location = useLocation();

    if (!user) return null;

    const links = [
    { name: 'My Bookings', path: '/dashboard?tab=bookings' },
    { name: 'My Rentals', path: '/dashboard?tab=rentals' },
    { name: 'Wishlist', path: '/wishlist' },
    { name: 'Messages', path: '/messages' },
    { name: 'Support Tickets', path: '/dashboard?tab=tickets' }
];

    if (user.roles?.includes('owner')) {
        links.push({
            name: 'Owner Dashboard',
            path: '/owner'
        });
    }

    if (user.roles?.includes('admin')) {
        links.push({
            name: 'Admin Dashboard',
            path: '/admin'
        });
    }

    links.push({
        name: 'Account Settings',
        path: '/account'
    });

    const currentPath = location.pathname === '/dashboard' &&
        !location.search
        ? '/dashboard?tab=bookings'
        : location.pathname + location.search;

    return (
        <aside className="min-w-0 rounded-2xl border bg-card p-4">

            <div className="mb-4 border-b pb-4">
                <h3 className="truncate font-semibold">
                    {user.name}
                </h3>

                <p className="text-sm text-muted-foreground">
                    StayPlex Dashboard
                </p>
            </div>

            <nav className="flex gap-2 overflow-x-auto lg:flex-col">

                {links.map(link => (
                    <Link
                        key={link.path}
                        to={link.path}
                        aria-current={
                            currentPath === link.path
                                ? 'page'
                                : undefined
                        }
                        className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-3 text-sm font-medium ${
                            currentPath === link.path
                                ? 'bg-primary text-primary-foreground'
                                : 'hover:bg-accent'
                        }`}
                    >
                        {link.name}
                    </Link>
                ))}

            </nav>

        </aside>
    );
}