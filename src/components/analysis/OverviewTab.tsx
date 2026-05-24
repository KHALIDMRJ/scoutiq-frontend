"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useFetch } from "@/hooks/useFetch";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { StatCard } from "@/components/dashboard/StatCard";

type Overview = {
  xg_home: number;
  xg_away: number;
  possession_home: number;
  possession_away: number;
  total_actions: number;
  home_team?: string;
  away_team?: string;
  timeline?: Array<{
    minute: number;
    xg_home: number;
    xg_away: number;
  }>;
};

const KPI_ICONS = {
  xgHome: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v18M3 12h18" />
    </svg>
  ),
  possession: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12a9 9 0 0118 0" fill="currentColor" opacity="0.25" />
    </svg>
  ),
  actions: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  ),
};

function TooltipContent({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string }>;
  label?: string | number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs shadow-lg">
      <p className="font-medium text-text mb-1">Minute {label}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-text-sub">
          <span
            aria-hidden
            className="h-2 w-2 rounded-full"
            style={{ background: p.color }}
          />
          <span className="text-text font-medium tabular-nums">
            {p.value.toFixed(2)}
          </span>
          <span>{p.name}</span>
        </p>
      ))}
    </div>
  );
}

export function OverviewTab({ matchId }: { matchId: string }) {
  const q = useFetch<Overview>(`/api/v1/matches/${matchId}/overview`);

  if (q.error) {
    return (
      <ErrorState
        title="Couldn't load overview"
        message={q.error}
        onRetry={q.retry}
      />
    );
  }

  const homeName = q.data?.home_team ?? "Home";
  const awayName = q.data?.away_team ?? "Away";
  const timeline = q.data?.timeline ?? [];

  const possessionHome =
    typeof q.data?.possession_home === "number"
      ? q.data.possession_home > 1
        ? q.data.possession_home
        : q.data.possession_home * 100
      : null;

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label={`xG ${homeName}`}
          value={q.data ? q.data.xg_home.toFixed(2) : "—"}
          hint="Expected goals"
          icon={KPI_ICONS.xgHome}
          loading={q.loading}
        />
        <StatCard
          label={`xG ${awayName}`}
          value={q.data ? q.data.xg_away.toFixed(2) : "—"}
          hint="Expected goals"
          icon={KPI_ICONS.xgHome}
          loading={q.loading}
        />
        <StatCard
          label="Possession"
          value={possessionHome !== null ? `${Math.round(possessionHome)}%` : "—"}
          hint={`${homeName} share`}
          icon={KPI_ICONS.possession}
          loading={q.loading}
        />
        <StatCard
          label="Total Actions"
          value={q.data ? q.data.total_actions.toLocaleString() : "—"}
          hint="SPADL events"
          icon={KPI_ICONS.actions}
          loading={q.loading}
        />
      </div>

      {/* xG Timeline */}
      <section className="rounded-xl border border-border bg-surface-2">
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-text">
              xG Buildup
            </h2>
            <p className="text-xs text-text-sub">
              Cumulative expected goals over time
            </p>
          </div>
        </header>
        <div className="p-3 sm:p-5">
          {q.loading ? (
            <Skeleton className="h-72 w-full" />
          ) : timeline.length === 0 ? (
            <div className="grid h-72 place-items-center text-sm text-text-sub">
              No timeline data yet
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={timeline}
                  margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="xgHomeFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f0b429" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#f0b429" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="xgAwayFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00E5A0" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#00E5A0" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.05)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="minute"
                    stroke="var(--text-sub)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: "var(--border)" }}
                    label={{
                      value: "Minute",
                      position: "insideBottom",
                      offset: -2,
                      fill: "var(--text-sub)",
                      fontSize: 10,
                    }}
                  />
                  <YAxis
                    stroke="var(--text-sub)"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: "var(--border)" }}
                    width={32}
                  />
                  <Tooltip
                    cursor={{ stroke: "var(--gold)", strokeWidth: 1 }}
                    content={<TooltipContent />}
                  />
                  <Legend
                    iconType="circle"
                    wrapperStyle={{ fontSize: 12, color: "var(--text-sub)" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="xg_home"
                    name={homeName}
                    stroke="#f0b429"
                    strokeWidth={2}
                    fill="url(#xgHomeFill)"
                    activeDot={{ r: 4, stroke: "#070d0a", strokeWidth: 2 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="xg_away"
                    name={awayName}
                    stroke="#00E5A0"
                    strokeWidth={2}
                    fill="url(#xgAwayFill)"
                    activeDot={{ r: 4, stroke: "#070d0a", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default OverviewTab;
