"use client";

import { useMemo, useState } from "react";
import { useFetch } from "@/hooks/useFetch";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";

type VaepRow = {
  player_id: string | number;
  player: string;
  position?: string;
  team?: string;
  vaep: number;
  goals: number;
  assists: number;
  key_passes: number;
  pressures: number;
};

type SortKey =
  | "rank"
  | "player"
  | "position"
  | "vaep"
  | "goals"
  | "assists"
  | "key_passes"
  | "pressures";
type SortDir = "asc" | "desc";

const COLUMNS: Array<{ key: SortKey; label: string; numeric?: boolean; align?: "left" | "right" }> = [
  { key: "rank", label: "Rank" },
  { key: "player", label: "Player" },
  { key: "position", label: "Pos" },
  { key: "vaep", label: "VAEP", numeric: true, align: "right" },
  { key: "goals", label: "G", numeric: true, align: "right" },
  { key: "assists", label: "A", numeric: true, align: "right" },
  { key: "key_passes", label: "Key P", numeric: true, align: "right" },
  { key: "pressures", label: "Press", numeric: true, align: "right" },
];

const MEDAL = [
  { ring: "ring-gold/50", bg: "bg-gold/10", text: "text-gold", label: "1" },
  {
    ring: "ring-[#c0c0c0]/50",
    bg: "bg-[#c0c0c0]/10",
    text: "text-[#d8d8d8]",
    label: "2",
  },
  {
    ring: "ring-[#cd7f32]/50",
    bg: "bg-[#cd7f32]/10",
    text: "text-[#e0a060]",
    label: "3",
  },
] as const;

export function VaepTab({ matchId }: { matchId: string }) {
  const q = useFetch<VaepRow[] | { items: VaepRow[] }>(
    `/api/v1/matches/${matchId}/vaep`
  );
  const [sortKey, setSortKey] = useState<SortKey>("vaep");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const rows = useMemo<VaepRow[]>(() => {
    if (!q.data) return [];
    return Array.isArray(q.data) ? q.data : q.data.items ?? [];
  }, [q.data]);

  const rankedByVaep = useMemo(() => {
    const idx = new Map<string | number, number>();
    [...rows]
      .sort((a, b) => b.vaep - a.vaep)
      .forEach((r, i) => idx.set(r.player_id, i + 1));
    return idx;
  }, [rows]);

  const sorted = useMemo(() => {
    const out = [...rows];
    out.sort((a, b) => {
      let av: string | number;
      let bv: string | number;
      if (sortKey === "rank") {
        av = rankedByVaep.get(a.player_id) ?? 0;
        bv = rankedByVaep.get(b.player_id) ?? 0;
      } else if (sortKey === "player" || sortKey === "position") {
        av = (a[sortKey] ?? "").toString().toLowerCase();
        bv = (b[sortKey] ?? "").toString().toLowerCase();
      } else {
        av = a[sortKey] as number;
        bv = b[sortKey] as number;
      }
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return out;
  }, [rows, sortKey, sortDir, rankedByVaep]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(
        COLUMNS.find((c) => c.key === key)?.numeric || key === "rank"
          ? "desc"
          : "asc"
      );
    }
  }

  if (q.error) {
    return (
      <ErrorState
        title="Couldn't load VAEP rankings"
        message={q.error}
        onRetry={q.retry}
      />
    );
  }

  return (
    <section className="rounded-xl border border-border bg-surface-2">
      <header className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <h2 className="font-display text-base font-semibold text-text">
            VAEP Rankings
          </h2>
          <p className="text-xs text-text-sub">
            Action-value contribution — top performers highlighted
          </p>
        </div>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              {COLUMNS.map((c) => {
                const isActive = sortKey === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={
                      isActive
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                    className={`px-4 py-3 text-[11px] font-medium uppercase tracking-wider ${
                      c.align === "right" ? "text-right" : "text-left"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(c.key)}
                      className={`group inline-flex items-center gap-1 transition-colors ${
                        c.align === "right" ? "flex-row-reverse" : ""
                      } ${
                        isActive
                          ? "text-text"
                          : "text-text-sub hover:text-text"
                      } focus:outline-none focus-visible:text-gold`}
                    >
                      {c.label}
                      <SortIcon active={isActive} dir={sortDir} />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {q.loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-border/60">
                  {COLUMNS.map((c, j) => (
                    <td key={j} className="px-4 py-3.5">
                      <Skeleton className="h-3 w-full max-w-24" />
                    </td>
                  ))}
                </tr>
              ))
            ) : sorted.length === 0 ? (
              <tr>
                <td
                  colSpan={COLUMNS.length}
                  className="px-4 py-12 text-center text-sm text-text-sub"
                >
                  No VAEP data for this match yet.
                </td>
              </tr>
            ) : (
              sorted.map((r) => {
                const rank = rankedByVaep.get(r.player_id) ?? 0;
                const medal = rank >= 1 && rank <= 3 ? MEDAL[rank - 1] : null;
                return (
                  <tr
                    key={r.player_id}
                    className="border-b border-border/60 last:border-0 transition-colors hover:bg-surface-3/40"
                  >
                    <td className="px-4 py-3.5">
                      <span
                        className={[
                          "inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums ring-1",
                          medal
                            ? `${medal.bg} ${medal.text} ${medal.ring}`
                            : "bg-surface-3 text-text-sub ring-border",
                        ].join(" ")}
                        aria-label={`Rank ${rank}`}
                      >
                        {rank}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-text">{r.player}</p>
                      {r.team && (
                        <p className="text-[11px] text-text-sub">{r.team}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-text-sub">
                      {r.position ?? "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-text tabular-nums">
                      {r.vaep.toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-text-sub">
                      {r.goals}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-text-sub">
                      {r.assists}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-text-sub">
                      {r.key_passes}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-text-sub">
                      {r.pressures}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className={`h-2.5 w-2.5 transition-opacity ${
        active ? "opacity-100" : "opacity-30 group-hover:opacity-60"
      }`}
      fill="currentColor"
      aria-hidden="true"
    >
      {active ? (
        dir === "asc" ? (
          <path d="M6 3l4 5H2z" />
        ) : (
          <path d="M6 9l4-5H2z" />
        )
      ) : (
        <>
          <path d="M6 3l3 4H3z" opacity="0.6" />
          <path d="M6 9l3-4H3z" opacity="0.6" />
        </>
      )}
    </svg>
  );
}

export default VaepTab;
