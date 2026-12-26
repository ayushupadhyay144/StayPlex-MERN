import StayPlexAssistant from './components/site/StayPlexAssistant';
import Messages from './routes/messages';
import React,{Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Routes,Route,Link,useLocation} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {Header} from './components/site/Header';
import {Footer} from './components/site/Footer';
import {Toaster} from './components/ui/sonner';
import {AppStateProvider,useUser} from './lib/app-state';
import Home from './routes/index';import Search from './routes/search';import Property from './routes/property.$id';import About from './routes/about';import Compare from './routes/compare';import Wishlist from './routes/wishlist';import Dashboard from './routes/dashboard';import Help from './routes/help';import Offers from './routes/offers';import List from './routes/list-your-property';import Policy from './routes/policies.$slug';import SignIn from './routes/sign-in';
import {Admin,Owner} from './routes/management';
import './lib/i18n';import './styles.css';
// Restore the selected theme before rendering.
try { document.documentElement.classList.toggle('dark',localStorage.getItem('stayplex-theme')==='dark'); } catch {}
const qc=new QueryClient({defaultOptions:{queries:{retry:1}}});
class ErrorBoundary extends React.Component{state={error:null};static getDerivedStateFromError(error){return {error}}render(){return this.state.error?<div className="container-page py-20"><h1 className="text-xl font-semibold">Could not load this page</h1><p className="my-4">{this.state.error.message}</p><button className="rounded-full bg-primary px-5 py-2 text-primary-foreground" onClick={()=>window.location.reload()}>Retry</button></div>:this.props.children}}
function Account() {

    const { user, isPending } = useUser();

    const [loggingOut, setLoggingOut] = React.useState(false);
    const [error, setError] = React.useState('');

    async function logout() {

        setLoggingOut(true);
        setError('');

        try {

            const response = await fetch('/api/auth/logout', {
                method: 'POST',
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error('Unable to sign out');
            }

            window.location.assign('/');

        } catch {

            setError('Logout failed. Please try again.');

        } finally {

            setLoggingOut(false);
        }
    }

    if (isPending) {
        return (
            <div className="container-page py-20">
                Loading your account...
            </div>
        );
    }

    if (!user) {
        return (
            <div className="container-page py-20 text-center">

                <h1 className="text-2xl font-bold">
                    Sign in to your account
                </h1>

                <Link
                    to="/sign-in"
                    className="mt-5 inline-flex rounded-xl bg-primary px-6 py-3 text-primary-foreground"
                >
                    Sign In
                </Link>

            </div>
        );
    }

    const initials = (user.name || 'StayPlex')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0])
        .join('')
        .toUpperCase();

    const links = [
        {
            title: 'My Bookings',
            description: 'Manage your hotel reservations',
            path: '/dashboard?tab=bookings'
        },
        {
            title: 'My Rentals',
            description: 'Rental applications and rent payments',
            path: '/dashboard?tab=rentals'
        },
        {
            title: 'Messages',
            description: 'Chat with property owners',
            path: '/messages'
        },
        {
            title: 'Wishlist',
            description: 'View your saved properties',
            path: '/wishlist'
        },
        {
            title: 'Reset Password',
            description: 'Secure your account using email verification',
            path: '/sign-in?mode=forgot'
        },
        {
            title: 'Support Tickets',
            description: 'Manage your support requests',
            path: '/dashboard?tab=tickets'
        }
    ];

    if (user.roles?.includes('owner')) {
        links.push({
            title: 'Owner Dashboard',
            description: 'Manage properties, tenants and payments',
            path: '/owner'
        });
    }

    if (user.roles?.includes('admin')) {
        links.push({
            title: 'Admin Dashboard',
            description: 'Manage and monitor StayPlex',
            path: '/admin'
        });
    }

    return (
        <div className="container-page py-8 sm:py-12">

            <div className="mb-8">

                <h1 className="text-3xl font-bold sm:text-4xl">
                    My Account
                </h1>

                <p className="mt-2 text-muted-foreground">
                    Manage your profile and account settings.
                </p>

            </div>

            <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">

                <aside className="min-w-0 self-start overflow-hidden rounded-2xl border bg-card shadow-sm">

                    <div className="h-24 bg-gradient-to-r from-primary to-primary/60" />

                    <div className="-mt-10 px-5 pb-6">

                        <div className="flex size-20 items-center justify-center rounded-full border-4 border-card bg-primary text-2xl font-bold text-primary-foreground shadow-lg">
                            {initials}
                        </div>

                        <h2 className="mt-4 break-words text-xl font-bold">
                            {user.name}
                        </h2>

                        <p className="break-all text-sm text-muted-foreground">
                            {user.email}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-2">

                            {user.roles?.map(role => (

                                <span
                                    key={role}
                                    className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium capitalize text-primary"
                                >
                                    {role}
                                </span>

                            ))}

                        </div>

                        <button
                            type="button"
                            onClick={logout}
                            disabled={loggingOut}
                            className="mt-6 w-full rounded-xl border border-destructive/30 py-3 text-sm font-medium text-destructive transition hover:bg-destructive/10 disabled:opacity-50"
                        >
                            {loggingOut
                                ? 'Signing out...'
                                : 'Sign out'}
                        </button>

                        {error && (
                            <p className="mt-3 text-sm text-destructive">
                                {error}
                            </p>
                        )}

                    </div>

                </aside>

                <div className="min-w-0 space-y-6">

                    <section className="rounded-2xl border bg-card p-5 sm:p-6">

                        <h2 className="mb-5 text-xl font-semibold">
                            Personal Information
                        </h2>

                        <div className="grid gap-5 sm:grid-cols-2">

                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Full name
                                </p>

                                <p className="mt-1 break-words font-medium">
                                    {user.name}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Email address
                                </p>

                                <p className="mt-1 break-all font-medium">
                                    {user.email}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Mobile number
                                </p>

                                <p className="mt-1 font-medium">
                                    {user.phone || 'Not provided'}
                                </p>
                            </div>

                        </div>

                    </section>

                    <section className="rounded-2xl border bg-card p-5 sm:p-6">

                        <h2 className="mb-5 text-xl font-semibold">
                            Account & Security
                        </h2>

                        <div className="grid gap-3 sm:grid-cols-2">

                            {links.map(link => (

                                <Link
                                    key={link.path}
                                    to={link.path}
                                    className="group rounded-xl border p-4 transition hover:border-primary hover:bg-accent/50"
                                >

                                    <div className="flex items-center justify-between gap-2">

                                        <h3 className="font-semibold">
                                            {link.title}
                                        </h3>

                                        <span className="text-primary transition group-hover:translate-x-1">
                                            →
                                        </span>

                                    </div>

                                    <p className="mt-2 text-xs text-muted-foreground">
                                        {link.description}
                                    </p>

                                </Link>

                            ))}

                        </div>

                    </section>

                </div>

            </div>

        </div>
    );
}
function App(){const loc=useLocation();return <><Header/><main className="min-h-[65vh]"><ErrorBoundary key={loc.pathname}><Suspense fallback={<div className="container-page py-20 animate-pulse">Loading StayPlex…</div>}><Routes><Route path="/" element={<Home/>}/><Route path="/search" element={<Search/>}/><Route path="/property/:id" element={<Property/>}/><Route path="/about" element={<About/>}/><Route path="/compare" element={<Compare/>}/><Route path="/wishlist" element={<Wishlist/>}/><Route path="/messages" element={<Messages />} /><Route path="/dashboard" element={<Dashboard/>}/><Route path="/help" element={<Help/>}/><Route path="/offers" element={<Offers/>}/><Route path="/list-your-property" element={<List/>}/><Route path="/policies/:slug" element={<Policy/>}/><Route path="/sign-in" element={<SignIn/>}/><Route path="/admin" element={<Admin/>}/><Route path="/owner" element={<Owner/>}/><Route path="/account" element={<Account/>}/><Route path="*" element={<div className="container-page py-20">Page not found. <Link to="/">Go home</Link></div>}/></Routes></Suspense></ErrorBoundary></main><Footer/><StayPlexAssistant /><Toaster/></>}
createRoot(document.getElementById('root')).render(<QueryClientProvider client={qc}><BrowserRouter><AppStateProvider><App/></AppStateProvider></BrowserRouter></QueryClientProvider>);
