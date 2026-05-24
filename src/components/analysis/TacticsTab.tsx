"use client";

import { useFetch } from "@/hooks/useFetch";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { FootballPitch } from "@/components/ui/FootballPitch";

type Player = {
  id: string | number;
  number?: number;
  name: string;
  x: number; // 0..100
  y: number; // 0..100
};

type Heat = { row: number; col: number; value: number };

type Weakness = {
  row: number;
  col: number;
  rowSpan?: number;
  colSpan?: number;
  label?: string;
};

type SideTactics = {
  team: string;
  formation: string; // e.g. "4-3-3"
  players: Player[];
  pressure_grid?: { cols: number; rows: number; cells: Heat[] } | Heat[];
  weakness_zones?: Weakness[];
};

type TacticsData = {
  home: SideTactics;
  away: SideTactics;
  summary?: string;
};

const VIEW_W = 800;
const VIEW_H = 520;
const sx = (n: number) => (n / 100) * VIEW_W;
const sy = (n: number) => (n / 100) * VIEW_H;

function normalizeGrid(
  g: SideTactics["pressure_grid"] | undefined
): { cells: Heat[]; cols: number; rows: number } {
  if (!g) return { cells: [], cols: 12, rows: 8 };
  if (Array.isArray(g)) return { cells: g, cols: 12, rows: 8 };
  return { cells: g.cells ?? [], cols: g.cols ?? 12, rows: g.rows ?? 8 };
}

function pressureColor(t: number) {
  const k = Math.max(0, Math.min(1, t));
  return `rgba(0, 229, 160, ${0.15 + k * 0.45})`;
}

function SideBoard({
  side,
  data,
}: {
  side: "home" | "away";
  data: SideTactics;
}) {
  const grid = normalizeGrid(data.pressure_grid);
  const maxV =
    grid.cells.reduce((m, c) => (Math.abs(c.value) > m ? Math.abs(c.value) : m), 0) ||
    1;
  const accent = side === "home" ? "#f0b429" : "#00E5A0";

  return (
    <article className="rounded-xl border border-border bg-surface-2 overflow-hidden">
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-text-sub">
            {side === "home" ? "Home" : "Away"}
          </p>
          <h3 className="font-display text-sm font-semibold text-text mt-0.5">
            {data.team}
          </h3>
        </div>
        <span
          className="inline-flex items-center rounded bg-surface-3 px-2 py-1 text-xs font-medium tabular-nums text-text ring-1 ring-border"
          aria-label={`Formation ${data.formation}`}
        >
          {data.formation}
        </span>
      </header>

      <div className="bg-pitch">
        <FootballPitch>
          {/* Pressure heatmap */}
          {grid.cells.length > 0 && (
            <g aria-label="Pressure heatmap" opacity={0.8}>
              {grid.cells.map((c) => {
                const cw = VIEW_W / grid.cols;
                const ch = VIEW_H / grid.rows;
                return (
                  <rect
                    key={`${c.row}-${c.col}`}
                    x={c.col * cw}
                    y={c.row * ch}
                    width={cw}
                    height={ch}
                    fill={pressureColor(Math.abs(c.value) / maxV)}
                  >
                    <title>{`Pressure ${c.value.toFixed(2)}`}</title>
                  </rect>
                );
              })}
            </g>
          )}

          {/* Weakness zones */}
          {data.weakness_zones?.map((w, i) => {
            const cw = VIEW_W / 12;
            const ch = VIEW_H / 8;
            return (
              <g key={i}>
                <rect
                  x={w.col * cw}
                  y={w.row * ch}
                  width={(w.colSpan ?? 1) * cw}
                  height={(w.rowSpan ?? 1) * ch}
                  fill="rgba(239,68,68,0.18)"
                  stroke="rgba(239,68,68,0.7)"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                />
                {w.label && (
                  <text
                    x={w.col * cw + 6}
                    y={w.row * ch + 14}
                    fill="#fecaca"
                    fontSize={11}
                    fontWeight={500}
                  >
                    {w.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Players */}
          {data.players.map((p) => (
            <g key={p.id}>
              <title>
                {p.number ? `#${p.number} ` : ""}
                {p.name}
              </title>
              <circle
                cx={sx(p.x)}
                cy={sy(p.y)}
                r={16}
                fill={accent}
                opacity={0.18}
              />
              <circle
                cx={sx(p.x)}
                cy={sy(p.y)}
                r={10}
                fill={accent}
                stroke="#070d0a"
                strokeWidth={1.5}
              />
              <text
                x={sx(p.x)}
                y={sy(p.y) + 4}
                textAnchor="middle"
                fontSize={11}
                fontWeight={700}
                fill="#070d0a"
              >
                {p.number ?? ""}
              </text>
              <text
                x={sx(p.x)}
                y={sy(p.y) + 28}
                textAnchor="middle"
                fontSize={10}
                fill="rgba(255,255,255,0.85)"
              >
                {p.name.split(" ").slice(-1)[0]}
              </text>
            </g>
          ))}
        </FootballPitch>
      </div>
    </article>
  );
}

export function TacticsTab({ matchId }: { matchId: string }) {
  const q = useFetch<TacticsData>(`/api/v1/matches/${matchId}/tactics`);

  if (q.error) {
    return (
      <ErrorState
        title="Couldn't load tactics"
        message={q.error}
        onRetry={q.retry}
      />
    );
  }

  return (
    <div className="space-y-5">
      {q.loading ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Skeleton className="aspect-[800/580] w-full rounded-xl" />
          <Skeleton className="aspect-[800/580] w-full rounded-xl" />
        </div>
      ) : q.data ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <SideBoard side="home" data={q.data.home} />
          <SideBoard side="away" data={q.data.away} />
        </div>
      ) : null}

      {/* AI summary */}
      <section className="rounded-xl border border-border bg-surface-2 p-5">
        <header className="flex items-center gap-2 mb-3">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-gold/10 text-gold ring-1 ring-gold/20">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
              <path d="M9 11.5V8a3 3 0 116 0v3.5" />
              <path d="M5 11h14v8a2 2 0 01-2 2H7a2 2 0 01-2-2z" />
            </svg>
          </span>
          <h3 className="font-display text-sm font-semibold text-text">
            Tactical summary
          </h3>
        </header>
        {q.loading ? (
          <div className="space-y-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-[92%]" />
            <Skeleton className="h-3 w-[78%]" />
          </div>
        ) : q.data?.summary ? (
          <p className="text-sm text-text leading-relaxed whitespace-pre-line">
            {q.data.summary}
          </p>
        ) : (
          <p className="text-sm text-text-sub">No AI summary available yet.</p>
        )}
      </section>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-text-sub">
        <div className="flex items-center gap-2">
          <span aria-hidden className="inline-block h-3 w-6 rounded bg-[rgba(0,229,160,0.5)]" />
          <span>Pressure intensity</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block h-3 w-6 rounded border border-dashed border-danger bg-danger/20"
          />
          <span>Weakness zone</span>
        </div>
      </div>
    </div>
  );
}

export default TacticsTab;
