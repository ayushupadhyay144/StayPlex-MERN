export default function PageLoadingSkeleton() {
    return (
        <div
            className="container-page py-8 sm:py-12"
            role="status"
            aria-live="polite"
        >
            <span className="sr-only">
                Loading StayPlex...
            </span>

            <div
                aria-hidden="true"
                className="motion-safe:animate-pulse"
            >
                <div className="mb-8 space-y-3">
                    <div className="h-8 w-2/3 max-w-sm rounded-lg bg-muted" />
                    <div className="h-4 w-full max-w-lg rounded-md bg-muted" />
                </div>

                <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {Array.from({ length: 4 }, (_, i) => (
                        <div
                            key={i}
                            className="h-12 rounded-xl bg-muted"
                        />
                    ))}
                </div>

                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }, (_, i) => (
                        <div
                            key={i}
                            className="overflow-hidden rounded-2xl border bg-card shadow-soft"
                        >
                            <div className="aspect-[16/10] bg-muted" />

                            <div className="space-y-4 p-5">
                                <div className="h-5 w-3/4 rounded-md bg-muted" />
                                <div className="h-3 w-1/2 rounded-md bg-muted" />

                                <div className="flex gap-2">
                                    <div className="h-6 w-14 rounded-full bg-muted" />
                                    <div className="h-6 w-16 rounded-full bg-muted" />
                                    <div className="h-6 w-12 rounded-full bg-muted" />
                                </div>

                                <div className="border-t pt-4">
                                    <div className="h-6 w-1/3 rounded-md bg-muted" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}