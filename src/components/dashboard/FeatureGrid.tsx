import Link from "next/link";

type Shortcut = {
  href: string;
  label: string;
  description: string;
  icon: React.ReactNode;
};

const SHORTCUTS: Shortcut[] = [
  {
    href: "/analysis?view=xg-map",
    label: "xG Map",
    description: "Shot locations + xG values",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="6" width="20" height="12" rx="1" />
        <circle cx="7" cy="12" r="1.5" />
        <circle cx="12" cy="10" r="1.5" />
        <circle cx="16" cy="14" r="1.5" />
        <line x1="12" y1="6" x2="12" y2="18" />
      </svg>
    ),
  },
  {
    href: "/analysis?view=xt-heatmap",
    label: "xT Heatmap",
    description: "Threat-weighted territory",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="6" width="20" height="12" rx="1" />
        <path d="M2 14h6l3-4 4 6 3-3 4 2" />
      </svg>
    ),
  },
  {
    href: "/players?rank=vaep",
    label: "VAEP Rankings",
    description: "Action-value player board",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="4" y1="20" x2="4" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="20" y1="20" x2="20" y2="14" />
      </svg>
    ),
  },
  {
    href: "/scout",
    label: "AI Scout",
    description: "Find players by profile",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <line x1="20" y1="20" x2="16.5" y2="16.5" />
        <path d="M11 8v3l2 1" />
      </svg>
    ),
  },
  {
    href: "/chat",
    label: "AI Chat",
    description: "Ask your analyst",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
      </svg>
    ),
  },
];

export function FeatureGrid() {
  return (
    <section aria-label="Feature shortcuts">
      <h2 className="text-xs font-medium uppercase tracking-wider text-text-sub mb-3">
        Jump into
      </h2>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {SHORTCUTS.map((s) => (
          <li key={s.href}>
            <Link
              href={s.href}
              className="group flex h-full flex-col gap-2 rounded-xl border border-border bg-surface-2 p-4 transition-all hover:border-gold/40 hover:bg-surface-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-surface-3 text-text-sub ring-1 ring-border transition-colors group-hover:bg-gold/10 group-hover:text-gold group-hover:ring-gold/30">
                {s.icon}
              </span>
              <div>
                <p className="text-sm font-medium text-text">{s.label}</p>
                <p className="mt-0.5 text-[11px] text-text-sub line-clamp-2">
                  {s.description}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default FeatureGrid;
