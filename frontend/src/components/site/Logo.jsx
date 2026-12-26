export function Logo({ className = "" }) {
    return (<span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" className="fill-primary"/>
        <path d="M14 31 32 15l18 16" fill="none" className="stroke-primary-foreground" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M21 33v15h22V33" fill="none" className="stroke-primary-foreground" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="32" cy="39" r="4.5" className="fill-saffron"/>
      </svg>
      <span className="font-display text-xl font-semibold tracking-tight">
        Stay<span className="text-primary">Plex</span>
      </span>
    </span>);
}
