"use client";

import { useMemo, useState } from "react";
import { useFetch } from "@/hooks/useFetch";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { FootballPitch } from "@/components/ui/FootballPitch";

type Side = "home" | "away" | "both";

type Shot = {
  id: string | number;
  x: number; // 0..100
  y: number; // 0..100
  xg: number;
  goal: boolean;
  team: "home" | "away";
  player?: string;
  minute?: number;
};

type XtCell = { row: number; col: number; value: number };

type MapsData = {
  home_team?: string;
  away_team?: string;
  shots: Shot[];
  xt_grid?: { cols: number; rows: number; cells: XtCell[] } | XtCell[];
};

const VIEW_W = 800;
const VIEW_H = 520;

// Map normalized 0..100 to viewBox coords
const sx = (n: number) => (n / 100) * VIEW_W;
const sy = (n: number) => (n / 100) * VIEW_H;

function heatColor(t: number) {
  // t in 0..1; green -> yellow -> red
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.5) {
    // green -> yellow
    const k = clamped / 0.5;
    const r = Math.round(34 + (240 - 34) * k);
    const g = Math.round(197 + (180 - 197) * k);
    const b = Math.round(94 + (41 - 94) * k);
    return `rgba(${r},${g},${b},0.55)`;
  }
  // yellow -> red
  const k = (clamped - 0.5) / 0.5;
  const r = Math.round(240 + (239 - 240) * k);
  const g = Math.round(180 + (68 - 180) * k);
  const b = Math.round(41 + (68 - 41) * k);
  return `rgba(${r},${g},${b},${0.55 + k * 0.2})`;
}

function normalizeGrid(
  grid: MapsData["xt_grid"]
): { cells: XtCell[]; cols: number; rows: number } {
  if (!grid) return { cells: [], cols: 12, rows: 8 };
  if (Array.isArray(grid)) {
    return { cells: grid, cols: 12, rows: 8 };
  }
  return { cells: grid.cells ?? [], cols: grid.cols ?? 12, rows: grid.rows ?? 8 };
}

export function MapsTab({ matchId }: { matchId: string }) {
  const q = useFetch<MapsData>(`/api/v1/matches/${matchId}/maps`);
  const [side, setSide] = useState<Side>("both");
  const [showShots, setShowShots] = useState(true);
  const [showHeat, setShowHeat] = useState(true);

  const filteredShots = useMemo(() => {
    if (!q.data?.shots) return [];
    if (side === "both") return q.data.shots;
    return q.data.shots.filter((s) => s.team === side);
  }, [q.data, side]);

  const grid = normalizeGrid(q.data?.xt_grid);
  const maxXt = useMemo(
    () =>
      grid.cells.reduce(
        (m, c) => (Math.abs(c.value) > m ? Math.abs(c.value) : m),
        0
      ) || 1,
    [grid.cells]
  );

  if (q.error) {
    return (
      <ErrorState
        title="Couldn't load maps"
        message={q.error}
        onRetry={q.retry}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="radiogroup"
          aria-label="Filter shots by team"
          className="inline-flex rounded-lg border border-border bg-surface-2 p-1"
        >
          {(
            [
              { value: "home", label: q.data?.home_team ?? "Home" },
              { value: "both", label: "Both" },
              { value: "away", label: q.data?.away_team ?? "Away" },
            ] as Array<{ value: Side; label: string }>
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={side === opt.value}
              onClick={() => setSide(opt.value)}
              className={[
                "inline-flex h-9 min-w-[5rem] items-center justify-center rounded-md px-3 text-xs font-medium transition-colors",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40",
                side === opt.value
                  ? "bg-gold text-surface"
                  : "text-text-sub hover:text-text",
              ].join(" ")}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <LayerToggle
            label="Shots"
            on={showShots}
            onChange={setShowShots}
            color="#f0b429"
          />
          <LayerToggle
            label="xT heatmap"
            on={showHeat}
            onChange={setShowHeat}
            color="#00E5A0"
          />
        </div>
      </div>

      {/* Pitch */}
      <section className="overflow-hidden rounded-xl border border-border bg-pitch">
        {q.loading ? (
          <Skeleton className="aspect-[800/520] w-full" />
        ) : (
          <FootballPitch>
            {/* xT heatmap */}
            {showHeat && grid.cells.length > 0 && (
              <g aria-label="xT heatmap" opacity={0.8}>
                {grid.cells.map((c) => {
                  const cellW = VIEW_W / grid.cols;
                  const cellH = VIEW_H / grid.rows;
                  return (
                    <rect
                      key={`${c.row}-${c.col}`}
                      x={c.col * cellW}
                      y={c.row * cellH}
                      width={cellW}
                      height={cellH}
                      fill={heatColor(Math.abs(c.value) / maxXt)}
                    >
                      <title>{`Zone ${c.row + 1},${c.col + 1} — xT ${c.value.toFixed(3)}`}</title>
                    </rect>
                  );
                })}
              </g>
            )}

            {/* Shots */}
            {showShots &&
              filteredShots.map((s) => {
                const r = Math.max(6, Math.min(24, 6 + s.xg * 26));
                const fill =
                  s.team === "home" ? "rgba(240,180,41,0.45)" : "rgba(0,229,160,0.45)";
                const stroke = s.team === "home" ? "#f0b429" : "#00E5A0";
                return (
                  <g key={s.id} className="cursor-pointer">
                    <title>
                      {`${s.player ? `${s.player} — ` : ""}xG ${s.xg.toFixed(2)}${s.minute ? ` · ${s.minute}'` : ""}${s.goal ? " · GOAL" : ""}`}
                    </title>
                    <circle
                      cx={sx(s.x)}
                      cy={sy(s.y)}
                      r={r}
                      fill={s.goal ? "#fff" : fill}
                      stroke={stroke}
                      strokeWidth={s.goal ? 3 : 1.5}
                    />
                    {s.goal && (
                      <circle
                        cx={sx(s.x)}
                        cy={sy(s.y)}
                        r={r * 0.4}
                        fill={stroke}
                      />
                    )}
                  </g>
                );
              })}
          </FootballPitch>
        )}
      </section>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-text-sub">
        <LegendItem
          color="#f0b429"
          label={`${q.data?.home_team ?? "Home"} shots`}
        />
        <LegendItem
          color="#00E5A0"
          label={`${q.data?.away_team ?? "Away"} shots`}
        />
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block h-2.5 w-2.5 rounded-full bg-white ring-2 ring-gold"
          />
          <span>Goal</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-text-sub">Circle size = xG</span>
        </div>
        <div className="flex items-center gap-2">
          <span aria-hidden className="inline-block h-3 w-16 rounded bg-gradient-to-r from-success via-gold to-danger" />
          <span>Low → High threat (xT)</span>
        </div>
      </div>
    </div>
  );
}

function LayerToggle({
  label,
  on,
  onChange,
  color,
}: {
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
  color: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={[
        "inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40",
        on
          ? "border-gold/30 bg-gold/[0.06] text-text"
          : "border-border bg-surface-2 text-text-sub hover:text-text",
      ].join(" ")}
    >
      <span
        aria-hidden
        className="h-2 w-2 rounded-full"
        style={{ background: on ? color : "var(--text-sub)" }}
      />
      {label}
    </button>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        aria-hidden
        className="inline-block h-2.5 w-2.5 rounded-full"
        style={{ background: color }}
      />
      <span>{label}</span>
    </div>
  );
}

export default MapsTab;
