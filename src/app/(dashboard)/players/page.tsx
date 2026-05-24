"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
} from "recharts";
import * as Dialog from "@radix-ui/react-dialog";
import { useFetch } from "@/hooks/useFetch";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";

// ─── Types ────────────────────────────────────────────────────────────────────

type Player = {
  id: string | number;
  name: string;
  position: string;
  team: string;
  league?: string;
  nationality?: string;
  age?: number;
  // analytics
  vaep_score?: number;
  vaep_rating?: number;
  xg_contribution?: number;
  xg_per90?: number;
  xt_value?: number;
  // radar axes (0–100)
  pace?: number;
  shooting?: number;
  passing?: number;
  dribbling?: number;
  defending?: number;
  physical?: number;
  // extras
  appearances?: number;
  goals?: number;
  assists?: number;
  minutes_played?: number;
};

type PlayersResponse = Player[] | { items: Player[]; total?: number };

const POSITIONS = ["All", "GK", "CB", "LB", "RB", "CDM", "CM", "CAM", "LW", "RW", "ST", "CF"];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function normalize(players: PlayersResponse): Player[] {
  return Array.isArray(players) ? players : players.items ?? [];
}

function radarData(p: Player) {
  return [
    { axis: "Pace", value: p.pace ?? 0 },
    { axis: "Shoot", value: p.shooting ?? 0 },
    { axis: "Pass", value: p.passing ?? 0 },
    { axis: "Drib", value: p.dribbling ?? 0 },
    { axis: "Def", value: p.defending ?? 0 },
    { axis: "Phys", value: p.physical ?? 0 },
  ];
}

function vaepColor(v?: number) {
  if (!v) return "bg-text-sub/30";
  if (v >= 0.7) return "bg-success";
  if (v >= 0.4) return "bg-gold";
  return "bg-danger";
}

function positionBg(pos: string) {
  if (["GK"].includes(pos)) return "bg-purple-500/15 text-purple-400 ring-purple-500/25";
  if (["CB", "LB", "RB"].includes(pos)) return "bg-blue-500/15 text-blue-400 ring-blue-500/25";
  if (["CDM", "CM", "CAM"].includes(pos)) return "bg-teal-500/15 text-teal-400 ring-teal-500/25";
  return "bg-gold/15 text-gold ring-gold/25";
}

// ─── Mini radar ───────────────────────────────────────────────────────────────

function MiniRadar({ player }: { player: Player }) {
  const data = radarData(player);
  const hasData = data.some((d) => d.value > 0);
  if (!hasData)
    return (
      <div className="flex h-[80px] items-center justify-center text-[10px] text-text-sub">
        No radar data
      </div>
    );
  return (
    <ResponsiveContainer width="100%" height={80}>
      <RadarChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
        <PolarGrid stroke="var(--border)" />
        <PolarAngleAxis
          dataKey="axis"
          tick={{ fill: "var(--text-sub)", fontSize: 8 }}
          tickLine={false}
        />
        <Radar
          dataKey="value"
          stroke="#f0b429"
          fill="#f0b429"
          fillOpacity={0.18}
          strokeWidth={1.2}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}

// ─── Full radar (modal) ───────────────────────────────────────────────────────

function FullRadar({ player }: { player: Player }) {
  const data = radarData(player);
  return (
    <ResponsiveContainer width="100%" height={220}>
      <RadarChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
        <PolarGrid stroke="var(--border)" />
        <PolarAngleAxis
          dataKey="axis"
          tick={{ fill: "var(--text-sub)", fontSize: 11 }}
          tickLine={false}
        />
        <Radar
          dataKey="value"
          stroke="#f0b429"
          fill="#f0b429"
          fillOpacity={0.22}
          strokeWidth={1.8}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}

// ─── VAEP bar ─────────────────────────────────────────────────────────────────

function VaepBar({ value }: { value?: number }) {
  const pct = Math.min(100, Math.round((value ?? 0) * 100));
  return (
    <div className="mt-2">
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="text-text-sub">VAEP</span>
        <span className="tabular-nums font-medium text-text">
          {value !== undefined ? value.toFixed(3) : "—"}
        </span>
      </div>
      <div className="h-1 rounded-full bg-surface-3">
        <div
          className={`h-full rounded-full transition-all ${vaepColor(value)}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── Player card ──────────────────────────────────────────────────────────────

function PlayerCard({
  player,
  onClick,
}: {
  player: Player;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full flex-col rounded-2xl border border-border bg-surface-2 p-4 text-left transition-all hover:border-gold/40 hover:bg-surface-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold text-text group-hover:text-gold transition-colors">
            {player.name}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-text-sub">{player.team}</p>
        </div>
        <span
          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${positionBg(player.position)}`}
        >
          {player.position}
        </span>
      </div>

      {/* Mini radar */}
      <div className="mt-3 w-full">
        <MiniRadar player={player} />
      </div>

      {/* Stats row */}
      <div className="mt-2 flex items-center gap-3 text-[11px] text-text-sub">
        <span>
          xG{" "}
          <span className="font-medium text-text tabular-nums">
            {player.xg_contribution?.toFixed(2) ?? "—"}
          </span>
        </span>
        {player.goals !== undefined && (
          <span>
            G{" "}
            <span className="font-medium text-text tabular-nums">{player.goals}</span>
          </span>
        )}
        {player.assists !== undefined && (
          <span>
            A{" "}
            <span className="font-medium text-text tabular-nums">{player.assists}</span>
          </span>
        )}
      </div>

      {/* VAEP */}
      <VaepBar value={player.vaep_score ?? player.vaep_rating} />
    </button>
  );
}

// ─── Skeleton card ────────────────────────────────────────────────────────────

function CardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-surface-2 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-1.5 h-3 w-20" />
        </div>
        <Skeleton className="h-5 w-8 rounded-md" />
      </div>
      <Skeleton className="mt-3 h-[80px] w-full rounded-xl" />
      <Skeleton className="mt-3 h-3 w-24" />
      <Skeleton className="mt-3 h-1.5 w-full rounded-full" />
    </div>
  );
}

// ─── Detail stat row ──────────────────────────────────────────────────────────

function StatRow({ label, value }: { label: string; value: string | number | undefined }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <span className="text-text-sub">{label}</span>
      <span className="tabular-nums font-medium text-text">{value ?? "—"}</span>
    </div>
  );
}

// ─── Player detail modal ─────────────────────────────────────────────────────

function PlayerModal({
  player,
  open,
  onOpenChange,
}: {
  player: Player | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  if (!player) return null;
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm data-[state=open]:animate-[fadeIn_150ms_ease]" />
        <Dialog.Content
          className="fixed inset-x-4 top-[50%] z-50 max-h-[90dvh] max-w-lg mx-auto translate-y-[-50%] overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl data-[state=open]:animate-[slideUp_200ms_ease]"
          aria-describedby="player-modal-desc"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="font-display text-xl font-semibold text-text">
                {player.name}
              </Dialog.Title>
              <p id="player-modal-desc" className="mt-0.5 text-sm text-text-sub">
                {player.position} · {player.team}
                {player.league ? ` · ${player.league}` : ""}
              </p>
            </div>
            <Dialog.Close className="grid h-8 w-8 place-items-center rounded-lg text-text-sub hover:bg-surface-2 hover:text-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              <span className="sr-only">Close</span>
            </Dialog.Close>
          </div>

          {/* Radar */}
          <div className="mt-5">
            <FullRadar player={player} />
          </div>

          {/* Analytics */}
          <div className="mt-4 rounded-xl border border-border bg-surface-2 px-4 py-2 divide-y divide-border">
            <StatRow label="VAEP Score" value={(player.vaep_score ?? player.vaep_rating)?.toFixed(4)} />
            <StatRow label="xG Contribution" value={player.xg_contribution?.toFixed(3)} />
            <StatRow label="xG per 90" value={player.xg_per90?.toFixed(3)} />
            <StatRow label="xT Value" value={player.xt_value?.toFixed(4)} />
          </div>

          {/* Bio */}
          <div className="mt-3 rounded-xl border border-border bg-surface-2 px-4 py-2 divide-y divide-border">
            <StatRow label="Age" value={player.age} />
            <StatRow label="Nationality" value={player.nationality} />
            <StatRow label="Appearances" value={player.appearances} />
            <StatRow label="Goals" value={player.goals} />
            <StatRow label="Assists" value={player.assists} />
            <StatRow label="Minutes" value={player.minutes_played} />
          </div>

          <style jsx global>{`
            @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes slideUp { from { opacity: 0; transform: translate(-50%, calc(-50% + 16px)); } to { opacity: 1; transform: translate(-50%, -50%); } }
          `}</style>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PlayersPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [position, setPosition] = useState("All");
  const [minRating, setMinRating] = useState(0);
  const [league, setLeague] = useState("All");
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(search), 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [search]);

  // Build query string
  const queryPath = useMemo(() => {
    const p = new URLSearchParams();
    if (debouncedSearch) p.set("search", debouncedSearch);
    if (position !== "All") p.set("position", position);
    if (minRating > 0) p.set("min_vaep", String(minRating / 100));
    if (league !== "All") p.set("league", league);
    return `/api/v1/players?${p.toString()}`;
  }, [debouncedSearch, position, minRating, league]);

  const { data, loading, error, retry } = useFetch<PlayersResponse>(queryPath);

  const players = useMemo(() => (data ? normalize(data) : []), [data]);

  // Collect leagues for dropdown
  const leagues = useMemo(() => {
    const all = players.map((p) => p.league).filter(Boolean) as string[];
    return ["All", ...Array.from(new Set(all)).sort()];
  }, [players]);

  const handleClear = useCallback(() => {
    setSearch("");
    setDebouncedSearch("");
    setPosition("All");
    setMinRating(0);
    setLeague("All");
  }, []);

  const hasFilters = search || position !== "All" || minRating > 0 || league !== "All";

  return (
    <section>
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-text">
            Players
          </h1>
          <p className="mt-1 text-sm text-text-sub">
            Search, filter, and scout players across all competitions.
          </p>
        </div>
        {!loading && !error && (
          <span className="text-xs text-text-sub tabular-nums">
            {players.length} player{players.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <svg
            viewBox="0 0 24 24"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-sub"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search players…"
            className="h-10 w-full rounded-xl border border-border bg-surface-2 pl-9 pr-4 text-sm text-text placeholder:text-text-sub/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
            aria-label="Search players"
          />
        </div>

        {/* Position */}
        <select
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          className="h-10 rounded-xl border border-border bg-surface-2 px-3 text-sm text-text focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          aria-label="Filter by position"
        >
          {POSITIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        {/* League */}
        <select
          value={league}
          onChange={(e) => setLeague(e.target.value)}
          className="h-10 rounded-xl border border-border bg-surface-2 px-3 text-sm text-text focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          aria-label="Filter by league"
        >
          {leagues.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        {/* Min VAEP */}
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 px-3">
          <label htmlFor="min-vaep" className="text-xs text-text-sub whitespace-nowrap">
            Min VAEP
          </label>
          <input
            id="min-vaep"
            type="range"
            min={0}
            max={100}
            step={5}
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            className="w-24 accent-[#f0b429]"
          />
          <span className="text-xs tabular-nums text-text w-8 text-right">
            {(minRating / 100).toFixed(2)}
          </span>
        </div>

        {/* Clear */}
        {hasFilters && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-3 text-sm text-text-sub hover:text-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
            Clear
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="mt-8">
          <ErrorState message={error} onRetry={retry} />
        </div>
      )}

      {/* Grid */}
      {!error && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 9 }).map((_, i) => <CardSkeleton key={i} />)
            : players.length === 0
            ? (
              <div className="col-span-full flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface-2 px-6 py-16 text-center">
                <svg viewBox="0 0 24 24" className="h-10 w-10 text-text-sub" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <p className="text-sm font-medium text-text">No players found</p>
                <p className="text-xs text-text-sub">Try adjusting your search or filters.</p>
              </div>
            )
            : players.map((p) => (
              <PlayerCard
                key={p.id}
                player={p}
                onClick={() => setSelectedPlayer(p)}
              />
            ))}
        </div>
      )}

      {/* Detail modal */}
      <PlayerModal
        player={selectedPlayer}
        open={!!selectedPlayer}
        onOpenChange={(v) => { if (!v) setSelectedPlayer(null); }}
      />
    </section>
  );
}
