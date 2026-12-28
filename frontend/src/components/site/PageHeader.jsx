import { Inbox } from "lucide-react";

export function PageHeader({ eyebrow, title, children }) {
    return (
        <div className="border-b bg-secondary/50">
            <div className="container-page py-10 sm:py-14">

                {eyebrow && (
                    <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                        {eyebrow}
                    </p>
                )}

                <h1 className="mt-2 max-w-3xl text-3xl font-semibold sm:text-4xl">
                    {title}
                </h1>

                {children && (
                    <div className="mt-3 max-w-2xl text-muted-foreground">
                        {children}
                    </div>
                )}

            </div>
        </div>
    );
}

export function EmptyState({ title, children }) {
    return (
        <div className="rounded-3xl border border-dashed bg-card px-5 py-12 text-center shadow-soft sm:px-10 sm:py-16">

            <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Inbox
                    className="size-9"
                    strokeWidth={1.5}
                    aria-hidden="true"
                />
            </div>

            <p className="mt-5 break-words font-display text-xl font-semibold">
                {title}
            </p>

            {children && (
                <div className="mx-auto mt-3 flex max-w-md flex-col items-center gap-4 text-sm leading-relaxed text-muted-foreground">
                    {children}
                </div>
            )}

        </div>
    );
}

export function QueryError({ error }) {
    return (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {error instanceof Error
                ? error.message
                : "This could not be loaded. Please refresh the page."}
        </p>
    );
}

const TONES = {
    requested: "bg-saffron/20 text-saffron-foreground dark:text-saffron",
    pending: "bg-saffron/20 text-saffron-foreground dark:text-saffron",
    open: "bg-saffron/20 text-saffron-foreground dark:text-saffron",
    in_progress: "bg-accent text-accent-foreground",
    draft: "bg-muted text-muted-foreground",
    confirmed: "bg-success/15 text-success",
    approved: "bg-success/15 text-success",
    completed: "bg-success/15 text-success",
    resolved: "bg-success/15 text-success",
};

export function StatusBadge({ status }) {
    return (
        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${TONES[status] ?? "bg-destructive/10 text-destructive"}`}>
            {status.replace(/_/g, " ")}
        </span>
    );
}