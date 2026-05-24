"use client";

import Link from "next/link";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";

export type MatchRow = {
  id: string;
  name?: string;
  date: string;
  home_team: string;
  away_team: string;
  xg_home?: number | null;
  xg_away?: number | null;
  status: "queued" | "processing" | "ready" | "failed" | string;
};

type Props = {
  matches: MatchRow[] | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
};

function formatDate(d: string) {
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return d;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: MatchRow["status"] }) {
  const map: Record<string, { label: string; cls: string; dot: string }> = {
    ready: {
      label: "Ready",
      cls: "bg-success/10 text-success ring-success/20",
      dot: "bg-success",
    },
    processing: {
      label: "Processing",
      cls: "bg-gold/10 text-gold ring-gold/20",
      dot: "bg-gold animate-pulse",
    },
    queued: {
      label: "Queued",
      cls: "bg-surface-3 text-text-sub ring-border",
      dot: "bg-text-sub",
    },
    failed: {
      label: "Failed",
      cls: "bg-danger/10 text-danger ring-danger/20",
      dot: "bg-danger",
    },
  };
  const s = map[status] ?? map.queued;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${s.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {s.label}
    </span>
  );
}

function XgBar({ home, away }: { home: number; away: number }) {
  const total = Math.max(home + away, 0.01);
  const homePct = (home / total) * 100;
  return (
    <div className="flex items-center gap-2 w-40">
      <span className="w-9 text-right text-xs font-medium tabular-nums text-text">
        {home.toFixed(2)}
      </span>
      <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
        <div
          className="absolute inset-y-0 left-0 bg-gold"
          style={{ width: `${homePct}%` }}
        />
        <div
          className="absolute inset-y-0 right-0 bg-pitch-light"
          style={{ width: `${100 - homePct}%` }}
        />
      </div>
      <span className="w-9 text-left text-xs font-medium tabular-nums text-text">
        {away.toFixed(2)}
      </span>
    </div>
  );
}

export function RecentMatchesTable({ matches, loading, error, onRetry }: Props) {
  return (
    <section className="rounded-xl border border-border bg-surface-2">
      <header className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <h2 className="font-display text-base font-semibold text-text">
            Recent Matches
          </h2>
          <p className="text-xs text-text-sub">
            Tap a row to open the analysis view
          </p>
        </div>
        <Link
          href="/analysis"
          className="text-xs font-medium text-text-sub hover:text-gold transition-colors"
        >
          View all →
        </Link>
      </header>

      {error ? (
        <div className="p-5">
          <ErrorState
            title="Couldn't load matches"
            message={error}
            onRetry={onRetry}
            compact
          />
        </div>
      ) : loading ? (
        <div className="p-5 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-9 w-9 rounded-lg" />
              <Skeleton className="h-3 flex-1" />
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
      ) : !matches || matches.length === 0 ? (
        <div className="p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-3 text-text-sub">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M3 10h18M9 4v16" />
            </svg>
          </div>
          <p className="mt-3 text-sm font-medium text-text">No matches yet</p>
          <p className="mt-1 text-xs text-text-sub">
            Upload your first match to see it here.
          </p>
          <Link
            href="/upload"
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-gold px-3 text-xs font-medium text-surface hover:bg-gold/90 transition-colors"
          >
            Upload match
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th
                  scope="col"
                  className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-text-sub"
                >
                  Match
                </th>
                <th
                  scope="col"
                  className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-text-sub"
                >
                  Date
                </th>
                <th
                  scope="col"
                  className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-text-sub"
                >
                  Teams
                </th>
                <th
                  scope="col"
                  className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-text-sub"
                >
                  xG H / A
                </th>
                <th
                  scope="col"
                  className="px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-text-sub"
                >
                  Status
                </th>
                <th scope="col" className="px-5 py-3 sr-only">
                  Open
                </th>
              </tr>
            </thead>
            <tbody>
              {matches.map((m) => (
                <tr
                  key={m.id}
                  className="group border-b border-border/60 last:border-0 transition-colors hover:bg-surface-3/40 focus-within:bg-surface-3/40"
                >
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/analysis/${m.id}`}
                      className="font-medium text-text hover:text-gold transition-colors focus:outline-none focus-visible:underline"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{ position: "absolute" }}
                      />
                      {m.name ?? `${m.home_team} vs ${m.away_team}`}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 text-text-sub tabular-nums">
                    {formatDate(m.date)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="text-text">{m.home_team}</span>
                    <span className="mx-1.5 text-text-sub">vs</span>
                    <span className="text-text">{m.away_team}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <XgBar
                      home={typeof m.xg_home === "number" ? m.xg_home : 0}
                      away={typeof m.xg_away === "number" ? m.xg_away : 0}
                    />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={m.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/analysis/${m.id}`}
                      aria-label={`Open analysis for ${m.home_team} vs ${m.away_team}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-sub opacity-0 transition-all group-hover:opacity-100 group-focus-within:opacity-100 hover:text-gold focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4"
                        aria-hidden="true"
                      >
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default RecentMatchesTable;
