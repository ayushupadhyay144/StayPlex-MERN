import { Link } from 'react-router-dom';
import { Headset, ArrowUpRight, MapPin } from 'lucide-react';
import { useAppState } from '@/lib/app-state';
import { Logo } from './Logo';

export function Footer() {

    const { lang } = useAppState();
    const hi = lang === 'hi';

    const sections = [
        {
            title: hi ? 'ठहरने की जगहें' : 'Explore Stays',
            links: [
                {
                    name: hi ? 'होटल' : 'Hotels',
                    path: '/search?stay=short&category=hotel'
                },
                {
                    name: hi ? 'होमस्टे' : 'Homestays',
                    path: '/search?stay=short&category=homestay'
                },
                {
                    name: hi ? 'पीजी' : 'PG Accommodation',
                    path: '/search?stay=long&category=pg'
                },
                {
                    name: hi ? 'हॉस्टल' : 'Hostels',
                    path: '/search?stay=long&category=hostel'
                },
                {
                    name: hi ? 'कमरे' : 'Rooms',
                    path: '/search?stay=long&category=room,shared_room'
                },
                {
                    name: hi ? 'फ्लैट और अपार्टमेंट' : 'Flats & Apartments',
                    path: '/search?stay=long&category=flat,house'
                }
            ]
        },
        {
            title: hi ? 'कंपनी' : 'Company',
            links: [
                {
                    name: hi ? 'हमारे बारे में' : 'About StayPlex',
                    path: '/about'
                },
                {
                    name: hi ? 'ऑफर्स' : 'Offers & Discounts',
                    path: '/offers'
                },
                {
                    name: hi ? 'प्रॉपर्टी जोड़ें' : 'List Your Property',
                    path: '/list-your-property'
                },
                {
                    name: hi ? 'सहायता' : 'Contact & Help',
                    path: '/help'
                },
                {
                    name: hi ? 'पसंदीदा प्रॉपर्टी' : 'Wishlist',
                    path: '/wishlist'
                },
                {
                    name: hi ? 'तुलना करें' : 'Compare Properties',
                    path: '/compare'
                }
            ]
        },
        {
            title: hi ? 'नीतियाँ' : 'Legal & Policies',
            links: [
                {
                    name: hi ? 'गोपनीयता नीति' : 'Privacy Policy',
                    path: '/policies/privacy'
                },
                {
                    name: hi ? 'नियम और शर्तें' : 'Terms & Conditions',
                    path: '/policies/terms'
                },
                {
                    name: hi ? 'रद्दीकरण और रिफंड' : 'Cancellation & Refund',
                    path: '/policies/cancellation'
                },
                {
                    name: hi ? 'कुकी नीति' : 'Cookie Policy',
                    path: '/policies/cookies'
                }
            ]
        }
    ];

    return (
        <footer className="mt-12 border-t bg-card">

            <div className="container-page py-12">

                <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">

                    <div className="min-w-0 space-y-5">

                        <Link
                            to="/"
                            className="inline-flex"
                            aria-label="StayPlex home"
                        >
                            <Logo />
                        </Link>

                        <h2 className="text-xl font-semibold">
                            Find your stay.
                            <span className="block text-primary">
                                Anywhere in India.
                            </span>
                        </h2>

                        <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">

                            {hi
                                ? 'भारत में होटल, पीजी, कमरे और किराये के अपार्टमेंट खोजें।'
                                : 'Discover hotels, PGs, rooms and rental apartments across India, all in one place.'}

                        </p>

                        <div className="flex items-center gap-2 text-sm text-muted-foreground">

                            <MapPin
                                size={17}
                                className="text-primary"
                            />

                            India · INR (₹)

                        </div>

                        <Link
                            to="/help"
                            className="flex items-center gap-3 rounded-xl border bg-background p-3 transition hover:border-primary"
                        >

                            <div className="rounded-lg bg-primary/10 p-2 text-primary">
                                <Headset size={22} />
                            </div>

                            <div className="min-w-0 flex-1">

                                <p className="text-sm font-semibold">
                                    {hi ? 'सहायता चाहिए?' : 'Need assistance?'}
                                </p>

                                <p className="text-xs text-muted-foreground">
                                    {hi
                                        ? 'ग्राहक सहायता'
                                        : 'Booking & rental support'}
                                </p>

                            </div>

                            <ArrowUpRight
                                size={17}
                                className="text-primary"
                            />

                        </Link>

                    </div>

                    {sections.map(section => (

                        <nav
                            key={section.title}
                            aria-label={section.title}
                        >

                            <h3 className="mb-5 font-semibold">
                                {section.title}
                            </h3>

                            <ul className="space-y-3">

                                {section.links.map(link => (

                                    <li key={link.path}>

                                        <Link
                                            to={link.path}
                                            className="text-sm text-muted-foreground transition-colors hover:text-primary"
                                        >
                                            {link.name}
                                        </Link>

                                    </li>

                                ))}

                            </ul>

                        </nav>

                    ))}

                </div>

                <div className="mt-10 border-t pt-6">

                    <div className="flex flex-col gap-3 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">

                        <p>
                            © {new Date().getFullYear()} StayPlex.
                            {' '}All rights reserved.
                        </p>

                        <p>
                            Founded and developed by{' '}
                            <span className="font-semibold text-foreground">
                                Ayush Upadhyay
                            </span>
                        </p>

                    </div>

                </div>

            </div>

        </footer>
    );
}