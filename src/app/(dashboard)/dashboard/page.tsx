"use client";

import { useCallback, useEffect, useState } from "react";
import { api, extractErrorMessage } from "@/lib/api";
import { useFetch } from "@/hooks/useFetch";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  RecentMatchesTable,
  type MatchRow,
} from "@/components/dashboard/RecentMatchesTable";
import { QuickUploadCard } from "@/components/dashboard/QuickUploadCard";
import { FeatureGrid } from "@/components/dashboard/FeatureGrid";

type Me = {
  full_name?: string;
  name?: string;
  email?: string;
};

type Stats = {
  matches_analyzed: number;
  players_tracked: number;
  avg_xg_per_match: number;
  ai_reports_generated: number;
};

const EMPTY_STATS: Stats = {
  matches_analyzed: 0,
  players_tracked: 0,
  avg_xg_per_match: 0,
  ai_reports_generated: 0,
};

type RawMatch = {
  id?: string | number;
  match_id?: string | number;
  name?: string;
  date?: string;
  home_team?: string;
  away_team?: string;
  home_team_name?: string;
  away_team_name?: string;
  xg_home?: number | null;
  xg_away?: number | null;
  status?: string;
};

function toMatchRow(m: RawMatch): MatchRow {
  return {
    id: String(m.id ?? m.match_id ?? ""),
    name: m.name,
    date: m.date ?? "",
    home_team: m.home_team ?? m.home_team_name ?? "Home",
    away_team: m.away_team ?? m.away_team_name ?? "Away",
    xg_home: typeof m.xg_home === "number" ? m.xg_home : null,
    xg_away: typeof m.xg_away === "number" ? m.xg_away : null,
    status: m.status ?? "ready",
  };
}

function todayLong() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function firstName(me: Me | null) {
  const full = me?.full_name ?? me?.name ?? me?.email?.split("@")[0] ?? "";
  return full.trim().split(/\s+/)[0] || "Scout";
}

function fmtNumber(n: number | undefined) {
  if (n === undefined || n === null || Number.isNaN(n)) return "—";
  return n.toLocaleString();
}

function fmtDecimal(n: number | undefined, digits = 2) {
  if (n === undefined || n === null || Number.isNaN(n)) return "—";
  return n.toFixed(digits);
}

const ICONS = {
  matches: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18M9 4v16" />
    </svg>
  ),
  players: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2" />
      <circle cx="10" cy="7" r="4" />
    </svg>
  ),
  xg: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h6l2-4 2 8 2-4h6" />
    </svg>
  ),
  reports: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="14" y2="13" />
      <line x1="8" y1="17" x2="12" y2="17" />
    </svg>
  ),
};

export default function DashboardPage() {
  const meQ = useFetch<Me>("/api/v1/auth/me");

  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [statsLoading, setStatsLoading] = useState(true);
  const [matches, setMatches] = useState<MatchRow[] | null>(null);
  const [matchesLoading, setMatchesLoading] = useState(true);
  const [matchesError, setMatchesError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatsLoading(true);
    setMatchesLoading(true);
    setMatchesError(null);

    (async () => {
      const [matchesRes, playersRes] = await Promise.allSettled([
        api.get("/api/v1/matches"),
        api.get("/api/v1/players"),
      ]);
      if (cancelled) return;

      let rawMatches: RawMatch[] = [];
      if (matchesRes.status === "fulfilled") {
        const data = matchesRes.value.data;
        rawMatches = Array.isArray(data)
          ? data
          : (data?.matches ?? data?.items ?? []);
        setMatches(rawMatches.slice(0, 8).map(toMatchRow));
      } else {
        setMatches([]);
        setMatchesError(extractErrorMessage(matchesRes.reason) || "Couldn't load matches");
      }
      setMatchesLoading(false);

      const playerCount =
        playersRes.status === "fulfilled"
          ? (playersRes.value.data?.count ??
              playersRes.value.data?.players?.length ??
              0)
          : 0;

      const xgSum = rawMatches.reduce(
        (s, m) => s + (Number(m.xg_home) || 0) + (Number(m.xg_away) || 0),
        0,
      );
      const avgXg = rawMatches.length > 0 ? xgSum / rawMatches.length : 0;

      setStats({
        matches_analyzed: rawMatches.length,
        players_tracked: playerCount,
        avg_xg_per_match: avgXg,
        ai_reports_generated: 0,
      });
      setStatsLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  const name = firstName(meQ.data);
  const date = todayLong();

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <header className="flex flex-col gap-1.5">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-gold">
          {date}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-text">
          {meQ.loading ? (
            <span className="inline-flex items-center gap-3">
              Welcome back,{" "}
              <Skeleton className="inline-block h-8 w-32 align-middle" />
            </span>
          ) : (
            <>
              Welcome back, <span className="text-gold">{name}</span>
            </>
          )}
        </h1>
        <p className="text-sm text-text-sub">
          Here&apos;s what&apos;s happening across your scouting boards today.
        </p>
      </header>

      {/* Stats */}
      <section aria-label="Key metrics">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard
            label="Matches Analyzed"
            value={fmtNumber(stats.matches_analyzed)}
            hint="All-time"
            icon={ICONS.matches}
            loading={statsLoading}
          />
          <StatCard
            label="Players Tracked"
            value={fmtNumber(stats.players_tracked)}
            hint="Across your library"
            icon={ICONS.players}
            loading={statsLoading}
          />
          <StatCard
            label="Avg xG / Match"
            value={fmtDecimal(stats.avg_xg_per_match)}
            hint="Expected goals"
            icon={ICONS.xg}
            loading={statsLoading}
          />
          <StatCard
            label="AI Reports"
            value={fmtNumber(stats.ai_reports_generated)}
            hint="Generated for you"
            icon={ICONS.reports}
            loading={statsLoading}
          />
        </div>
      </section>

      {/* Two-column: upload + table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <QuickUploadCard />
        </div>
        <div className="lg:col-span-3">
          <RecentMatchesTable
            matches={matches}
            loading={matchesLoading}
            error={matchesError}
            onRetry={retry}
          />
        </div>
      </div>

      {/* Feature shortcuts */}
      <FeatureGrid />
    </div>
  );
}
