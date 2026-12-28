import { Link, useSearch } from "@/lib/router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/Logo";
import { AuthForm } from "@/components/site/AuthControls";
import { useUser } from "@/lib/app-state";

import {
    ArrowLeft,
    ArrowRight,
    Building2,
    KeyRound,
    MapPin
} from "lucide-react";

export default function SignInPage() {

    const s = useSearch();

    const { user, isPending } = useUser();

    const next =
        typeof s.next === "string" &&
        s.next.startsWith("/") &&
        !s.next.startsWith("//") &&
        !s.next.includes("\\")
            ? s.next
            : "/";

    return (

        <div className="container-page py-8 sm:py-12">

            <div className="mx-auto max-w-6xl">

                <Link
                    to="/"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-primary"
                >

                    <ArrowLeft className="size-4" />

                    Back to homepage

                </Link>

                <div className="grid overflow-hidden rounded-3xl border bg-card shadow-lg lg:grid-cols-2">

                    {/* Left image panel */}

                    <div className="relative hidden min-h-[680px] flex-col justify-between overflow-hidden bg-slate-900 p-10 text-white lg:flex">

                        <img
                            src="https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&auto=format&fit=crop"
                            alt=""
                            className="absolute inset-0 h-full w-full object-cover"
                            onError={e => {
                                e.currentTarget.style.visibility = "hidden";
                            }}
                        />

                        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/35 to-black/85" />

                        <div className="relative z-10">

                            <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm backdrop-blur-md">

                                <MapPin className="size-4" />

                                Discover India with StayPlex

                            </div>

                        </div>

                        <div className="relative z-10">

                            <h2 className="max-w-md text-4xl font-bold leading-tight xl:text-5xl">

                                Your next stay starts here.

                            </h2>

                            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/80">

                                Discover hotels, PGs, rooms
                                and apartments across India
                                with one StayPlex account.

                            </p>

                            <div className="mt-8 grid gap-3">

                                <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-md">

                                    <Building2 className="size-5" />

                                    <span className="text-sm">
                                        Discover and save properties
                                    </span>

                                </div>

                                <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-md">

                                    <KeyRound className="size-5" />

                                    <span className="text-sm">
                                        Manage bookings and rentals
                                    </span>

                                </div>

                            </div>

                        </div>

                    </div>

                    {/* Right authentication panel */}

                    <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">

                        <div className="w-full max-w-md">

                            <Logo className="justify-start" />

                            {s.error && (

                                <p
                                    role="alert"
                                    className="mt-5 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"
                                >

                                    Sign-in did not complete. Please try again.

                                </p>

                            )}

                            {isPending ? (

                                <p className="mt-8 text-sm text-muted-foreground">

                                    Loading your account...

                                </p>

                            ) : user ? (

                                <div className="mt-8">

                                    <h1 className="text-3xl font-bold">

                                        You're signed in

                                    </h1>

                                    <p className="mt-2 text-muted-foreground">

                                        Welcome back, {user.name}.

                                    </p>

                                    <Button
                                        asChild
                                        className="mt-6 h-12 w-full gap-2 rounded-xl"
                                    >

                                        <Link to="/">

                                            Go to homepage

                                            <ArrowRight className="size-4" />

                                        </Link>

                                    </Button>

                                </div>

                            ) : (

                                <AuthForm next={next} />

                            )}

                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
}