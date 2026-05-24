"use client";

import { useEffect, useMemo, useState } from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts";
import { useFetch } from "@/hooks/useFetch";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { FootballPitch } from "@/components/ui/FootballPitch";

type PlayerOption = {
  id: string | number;
  name: string;
  position?: string;
  team?: string;
};

type RadarStat = { axis: string; value: number; max?: number };

type ActionPoint = {
  minute: number;
  x: number; // 0..100
  y: number; // 0..100
  type: string;
  outcome?: "success" | "fail";
};

type Spotlight = {
  player: PlayerOption;
  radar: RadarStat[];
  actions: ActionPoint[];
};

const VIEW_W = 800;
const VIEW_H = 520;
const sx = (n: number) => (n / 100) * VIEW_W;
const sy = (n: number) => (n / 100) * VIEW_H;

function buildHeat(points: ActionPoint[], cols = 12, rows = 8) {
  if (points.length === 0) return [];
  const grid: number[][] = Array.from({ length: rows }, () =>
    Array(cols).fill(0)
  );
  const cw = 100 / cols;
  const ch = 100 / rows;
  let max = 0;
  for (const p of points) {
    const c = Math.min(cols - 1, Math.max(0, Math.floor(p.x / cw)));
    const r = Math.min(rows - 1, Math.max(0, Math.floor(p.y / ch)));
    grid[r][c] += 1;
    if (grid[r][c] > max) max = grid[r][c];
  }
  const out: Array<{ row: number; col: number; t: number }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = grid[r][c];
      if (v > 0) out.push({ row: r, col: c, t: v / max });
    }
  }
  return out;
}

export function PlayerSpotlightTab({ matchId }: { matchId: string }) {
  const playersQ = useFetch<PlayerOption[] | { items: PlayerOption[] }>(
    `/api/v1/matches/${matchId}/players`
  );
  const players: PlayerOption[] = useMemo(() => {
    if (!playersQ.data) return [];
    return Array.isArray(playersQ.data)
      ? playersQ.data
      : playersQ.data.items ?? [];
  }, [playersQ.data]);

  const [playerId, setPlayerId] = useState<string | null>(null);

  useEffect(() => {
    if (!playerId && players.length > 0) {
      setPlayerId(String(players[0].id));
    }
  }, [players, playerId]);

  const spotlightQ = useFetch<Spotlight>(
    playerId ? `/api/v1/matches/${matchId}/players/${playerId}` : null
  );

  const heatCells = useMemo(
    () => buildHeat(spotlightQ.data?.actions ?? []),
    [spotlightQ.data?.actions]
  );

  if (playersQ.error) {
    return (
      <ErrorState
        title="Couldn't load players"
        message={playersQ.error}
        onRetry={playersQ.retry}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Player picker */}
      <div className="flex flex-wrap items-center gap-3">
        <label
          htmlFor="player-picker"
          className="text-xs font-medium uppercase tracking-wider text-text-sub"
        >
          Player
        </label>
        <div className="relative">
          <select
            id="player-picker"
            value={playerId ?? ""}
            onChange={(e) => setPlayerId(e.target.value)}
            disabled={playersQ.loading || players.length === 0}
            className="h-10 appearance-none rounded-lg border border-border bg-surface-2 pl-3 pr-9 text-sm text-text transition-colors focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 disabled:opacity-50"
          >
            {playersQ.loading ? (
              <option>Loading…</option>
            ) : players.length === 0 ? (
              <option>No players</option>
            ) : (
              players.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}
                  {p.position ? ` · ${p.position}` : ""}
                  {p.team ? ` · ${p.team}` : ""}
                </option>
              ))
            )}
          </select>
          <svg
            viewBox="0 0 12 12"
            className="pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 text-text-sub"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M6 9l4-5H2z" />
          </svg>
        </div>
      </div>

      {spotlightQ.error ? (
        <ErrorState
          title="Couldn't load player profile"
          message={spotlightQ.error}
          onRetry={spotlightQ.retry}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Radar */}
          <section className="rounded-xl border border-border bg-surface-2">
            <header className="border-b border-border px-5 py-4">
              <h2 className="font-display text-base font-semibold text-text">
                Performance radar
              </h2>
              <p className="text-xs text-text-sub">
                Normalised against the match
              </p>
            </header>
            <div className="p-4">
              {spotlightQ.loading ? (
                <Skeleton className="aspect-square w-full" />
              ) : !spotlightQ.data?.radar || spotlightQ.data.radar.length === 0 ? (
                <div className="grid aspect-square w-full place-items-center text-sm text-text-sub">
                  No data
                </div>
              ) : (
                <div className="aspect-square w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart
                      data={spotlightQ.data.radar.map((r) => ({
                        axis: r.axis,
                        value: r.max ? (r.value / r.max) * 100 : r.value,
                        raw: r.value,
                      }))}
                      outerRadius="75%"
                    >
                      <PolarGrid stroke="rgba(255,255,255,0.08)" />
                      <PolarAngleAxis
                        dataKey="axis"
                        tick={{ fill: "var(--text-sub)", fontSize: 11 }}
                      />
                      <PolarRadiusAxis
                        angle={90}
                        domain={[0, 100]}
                        tick={false}
                        axisLine={false}
                      />
                      <Radar
                        name="value"
                        dataKey="value"
                        stroke="#f0b429"
                        fill="#f0b429"
                        fillOpacity={0.25}
                        strokeWidth={2}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>

          {/* Action heatmap */}
          <section className="overflow-hidden rounded-xl border border-border bg-surface-2">
            <header className="border-b border-border px-5 py-4">
              <h2 className="font-display text-base font-semibold text-text">
                Action heatmap
              </h2>
              <p className="text-xs text-text-sub">Where this player operated</p>
            </header>
            {spotlightQ.loading ? (
              <Skeleton className="aspect-[800/520] w-full" />
            ) : (
              <div className="bg-pitch">
                <FootballPitch>
                  {heatCells.map((c) => {
                    const cw = VIEW_W / 12;
                    const ch = VIEW_H / 8;
                    return (
                      <rect
                        key={`${c.row}-${c.col}`}
                        x={c.col * cw}
                        y={c.row * ch}
                        width={cw}
                        height={ch}
                        fill="#f0b429"
                        opacity={0.15 + c.t * 0.55}
                      />
                    );
                  })}
                  {spotlightQ.data?.actions.map((a, i) => (
                    <circle
                      key={i}
                      cx={sx(a.x)}
                      cy={sy(a.y)}
                      r={3}
                      fill={a.outcome === "fail" ? "#ef4444" : "#fff"}
                      opacity={0.65}
                    >
                      <title>
                        {`${a.minute}' · ${a.type}${
                          a.outcome ? ` · ${a.outcome}` : ""
                        }`}
                      </title>
                    </circle>
                  ))}
                </FootballPitch>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Timeline */}
      <section className="rounded-xl border border-border bg-surface-2">
        <header className="border-b border-border px-5 py-4">
          <h2 className="font-display text-base font-semibold text-text">
            Action timeline
          </h2>
          <p className="text-xs text-text-sub">Every action, minute-by-minute</p>
        </header>
        <div className="p-5">
          {spotlightQ.loading ? (
            <Skeleton className="h-12 w-full" />
          ) : !spotlightQ.data?.actions || spotlightQ.data.actions.length === 0 ? (
            <p className="text-sm text-text-sub">No actions recorded</p>
          ) : (
            <ActionTimeline actions={spotlightQ.data.actions} />
          )}
        </div>
      </section>
    </div>
  );
}

function ActionTimeline({ actions }: { actions: ActionPoint[] }) {
  const maxMinute = Math.max(95, ...actions.map((a) => a.minute));
  return (
    <div>
      <div className="relative h-12">
        {/* track */}
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border" />
        {/* halftime line */}
        <div
          className="absolute top-0 h-full w-px bg-text-sub/30"
          style={{ left: `${(45 / maxMinute) * 100}%` }}
          aria-hidden
        />
        {/* dots */}
        {actions.map((a, i) => {
          const fail = a.outcome === "fail";
          return (
            <span
              key={i}
              className={[
                "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full transition-transform hover:scale-150",
                fail ? "bg-danger" : "bg-gold",
              ].join(" ")}
              style={{ left: `${(a.minute / maxMinute) * 100}%` }}
              title={`${a.minute}' · ${a.type}${fail ? " · fail" : ""}`}
              aria-label={`${a.type} at minute ${a.minute}${fail ? ", failed" : ""}`}
            />
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums text-text-sub">
        <span>0&apos;</span>
        <span>45&apos;</span>
        <span>{maxMinute}&apos;</span>
      </div>
      <div className="mt-3 flex items-center gap-4 text-xs text-text-sub">
        <div className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-gold" />
          Success
        </div>
        <div className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-danger" />
          Failed
        </div>
      </div>
    </div>
  );
}

export default PlayerSpotlightTab;
