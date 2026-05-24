import { Skeleton } from "@/components/ui/Skeleton";

export type MatchSummary = {
  id: string;
  home_team: string;
  away_team: string;
  home_score?: number;
  away_score?: number;
  date?: string;
  competition?: string;
  venue?: string;
};

function formatDate(d?: string) {
  if (!d) return "";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return d;
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function MatchHeader({
  match,
  loading,
}: {
  match: MatchSummary | null;
  loading: boolean;
}) {
  if (loading) {
    return (
      <header className="rounded-xl border border-border bg-surface-2 p-6">
        <Skeleton className="h-3 w-32 mb-4" />
        <div className="flex items-center justify-between gap-6">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-8 w-40" />
        </div>
      </header>
    );
  }
  if (!match) return null;

  const home = match.home_score;
  const away = match.away_score;
  const showScore = typeof home === "number" && typeof away === "number";

  return (
    <header className="rounded-xl border border-border bg-surface-2 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-sub">
        {match.competition && (
          <span className="inline-flex items-center gap-1.5 rounded bg-gold/10 px-2 py-0.5 font-medium uppercase tracking-wider text-gold ring-1 ring-gold/20">
            {match.competition}
          </span>
        )}
        {match.date && <span>{formatDate(match.date)}</span>}
        {match.venue && (
          <>
            <span aria-hidden>·</span>
            <span>{match.venue}</span>
          </>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-6">
        <TeamLabel name={match.home_team} side="home" />

        {showScore ? (
          <div className="flex items-center gap-3 sm:gap-4 font-display text-4xl sm:text-5xl font-semibold tabular-nums tracking-tight">
            <span className={home! >= away! ? "text-text" : "text-text-sub"}>
              {home}
            </span>
            <span className="text-text-sub text-2xl">–</span>
            <span className={away! >= home! ? "text-text" : "text-text-sub"}>
              {away}
            </span>
          </div>
        ) : (
          <span className="text-xs text-text-sub">No score</span>
        )}

        <TeamLabel name={match.away_team} side="away" />
      </div>
    </header>
  );
}

function TeamLabel({ name, side }: { name: string; side: "home" | "away" }) {
  return (
    <div
      className={`flex items-center gap-3 ${
        side === "away" ? "flex-row-reverse text-right" : ""
      }`}
    >
      <span
        aria-hidden="true"
        className="grid h-10 w-10 sm:h-12 sm:w-12 shrink-0 place-items-center rounded-lg bg-pitch-light/30 text-gold ring-1 ring-pitch-light/50"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5 sm:h-6 sm:w-6"
        >
          <path d="M12 2l9 4-1 7c0 4-4 8-8 9-4-1-8-5-8-9L4 6z" />
        </svg>
      </span>
      <p className="font-display text-base sm:text-lg font-semibold text-text">
        {name}
      </p>
    </div>
  );
}

export default MatchHeader;
