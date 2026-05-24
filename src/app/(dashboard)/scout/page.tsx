"use client";

import { useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useFetch } from "@/hooks/useFetch";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { generateContent, buildSystemPrompt } from "@/lib/gemini";

// ─── Types ────────────────────────────────────────────────────────────────────

type Player = {
  id: string | number;
  name: string;
  position: string;
  team: string;
  league?: string;
  age?: number;
  vaep_score?: number;
  vaep_rating?: number;
  xg_contribution?: number;
  xg_per90?: number;
  xt_value?: number;
  pace?: number;
  shooting?: number;
  passing?: number;
  dribbling?: number;
  defending?: number;
  physical?: number;
  goals?: number;
  assists?: number;
  appearances?: number;
};

type PlayersResponse = Player[] | { items: Player[] };

type ScoutReport = {
  player_id: string | number;
  player_name: string;
  generated_at?: string;
  sections: {
    executive_summary?: string;
    technical_qualities?: string;
    physical_profile?: string;
    tactical_intelligence?: string;
    weaknesses?: string;
    scout_recommendation?: string;
  };
  raw?: string;
};

type HistoryEntry = {
  id: string;
  player_id: string | number;
  player_name: string;
  generated_at: string;
  summary: string;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function normalizePlayers(data: PlayersResponse): Player[] {
  return Array.isArray(data) ? data : data.items ?? [];
}

function radarData(players: Player[]) {
  const axes = ["pace", "shooting", "passing", "dribbling", "defending", "physical"] as const;
  const labels = ["Pace", "Shoot", "Pass", "Drib", "Def", "Phys"];
  return labels.map((label, i) => {
    const entry: Record<string, string | number> = { axis: label };
    players.forEach((p) => {
      entry[p.name] = p[axes[i]] ?? 0;
    });
    return entry;
  });
}

const RADAR_COLORS = ["#f0b429", "#34d399", "#60a5fa"];

// ─── Pen-writing animation ────────────────────────────────────────────────────

function PenAnimation() {
  return (
    <div className="flex flex-col items-center gap-5 py-16">
      <div className="relative h-16 w-16">
        <svg
          viewBox="0 0 48 48"
          className="h-full w-full"
          fill="none"
          aria-hidden
        >
          <path
            d="M8 38 L16 10 L24 30 L32 14 L40 38"
            stroke="#f0b429"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              strokeDasharray: 120,
              strokeDashoffset: 120,
              animation: "pen-draw 1.8s ease-in-out infinite",
            }}
          />
          <circle
            cx="40"
            cy="38"
            r="2.5"
            fill="#f0b429"
            style={{ animation: "pen-dot 1.8s ease-in-out infinite" }}
          />
        </svg>
        <style>{`
          @keyframes pen-draw {
            0%   { stroke-dashoffset: 120; opacity: 1; }
            70%  { stroke-dashoffset: 0;   opacity: 1; }
            85%  { stroke-dashoffset: 0;   opacity: 0.4; }
            100% { stroke-dashoffset: 120; opacity: 0; }
          }
          @keyframes pen-dot {
            0%, 65% { opacity: 0; transform: scale(0); }
            75%      { opacity: 1; transform: scale(1.3); }
            90%      { opacity: 1; transform: scale(1); }
            100%     { opacity: 0; transform: scale(0); }
          }
        `}</style>
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-text">Generating scouting report…</p>
        <p className="mt-1 text-xs text-text-sub">Analyzing VAEP, xG, tactical data</p>
      </div>
      {/* Animated lines mimicking text being written */}
      <div className="w-full max-w-xs space-y-2.5">
        {[1, 0.75, 0.9, 0.6, 0.8].map((w, i) => (
          <div
            key={i}
            className="h-2 rounded-full bg-surface-3 overflow-hidden"
            style={{ maxWidth: `${w * 100}%` }}
          >
            <div
              className="h-full rounded-full bg-gold/30"
              style={{
                animation: `pen-line 1.4s ease-in-out ${i * 0.18}s infinite alternate`,
              }}
            />
          </div>
        ))}
        <style>{`
          @keyframes pen-line {
            from { width: 0%; }
            to   { width: 100%; }
          }
        `}</style>
      </div>
    </div>
  );
}

// ─── Report section ───────────────────────────────────────────────────────────

const SECTION_META: Array<{
  key: keyof ScoutReport["sections"];
  label: string;
  icon: string;
}> = [
  { key: "executive_summary",    label: "Executive Summary",    icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" },
  { key: "technical_qualities",  label: "Technical Qualities",  icon: "M13 10V3L4 14h7v7l9-11h-7z" },
  { key: "physical_profile",     label: "Physical Profile",     icon: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" },
  { key: "tactical_intelligence",label: "Tactical Intelligence",icon: "M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" },
  { key: "weaknesses",           label: "Weaknesses",           icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" },
  { key: "scout_recommendation", label: "Scout Recommendation", icon: "M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" },
];

function ReportSection({
  meta,
  content,
}: {
  meta: (typeof SECTION_META)[0];
  content?: string;
}) {
  const [open, setOpen] = useState(true);
  if (!content) return null;
  return (
    <div className="rounded-xl border border-border bg-surface-2 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-surface-3/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold/10 text-gold ring-1 ring-gold/20">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={meta.icon} />
          </svg>
        </span>
        <span className="flex-1 font-display text-sm font-semibold text-text">{meta.label}</span>
        <svg
          viewBox="0 0 24 24"
          className={`h-4 w-4 text-text-sub transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && (
        <div className="border-t border-border px-5 py-4">
          <div className="prose-scout">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── History sidebar ──────────────────────────────────────────────────────────

function HistorySidebar({
  entries,
  onSelect,
  activeId,
}: {
  entries: HistoryEntry[];
  onSelect: (e: HistoryEntry) => void;
  activeId: string | null;
}) {
  if (entries.length === 0)
    return (
      <div className="px-3 py-6 text-center text-xs text-text-sub">
        No previous reports.
      </div>
    );
  return (
    <ul className="space-y-1 p-2">
      {entries.map((e) => (
        <li key={e.id}>
          <button
            type="button"
            onClick={() => onSelect(e)}
            className={[
              "w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40",
              activeId === e.id
                ? "bg-surface-3 text-text"
                : "text-text-sub hover:bg-surface-3/60 hover:text-text",
            ].join(" ")}
          >
            <p className="truncate font-medium">{e.player_name}</p>
            <p className="mt-0.5 truncate text-[11px] text-text-sub">
              {new Date(e.generated_at).toLocaleDateString()}
            </p>
          </button>
        </li>
      ))}
    </ul>
  );
}

// ─── Comparison panel ─────────────────────────────────────────────────────────

function ComparisonPanel({
  players,
  allPlayers,
  onAdd,
  onRemove,
}: {
  players: Player[];
  allPlayers: Player[];
  onAdd: (p: Player) => void;
  onRemove: (id: string | number) => void;
}) {
  const [verdict, setVerdict] = useState("");
  const [generating, setGenerating] = useState(false);
  const data = useMemo(() => (players.length >= 2 ? radarData(players) : []), [players]);
  const available = allPlayers.filter((p) => !players.find((s) => s.id === p.id));

  async function generateVerdict() {
    if (players.length < 2) return;
    setGenerating(true);
    setVerdict("");
    try {
      const system = buildSystemPrompt("en", null);
      const prompt = `Compare these football players analytically:\n${players
        .map(
          (p) =>
            `- ${p.name} (${p.position}, ${p.team}): VAEP=${(p.vaep_score ?? p.vaep_rating ?? 0).toFixed(3)}, xG=${(p.xg_contribution ?? 0).toFixed(2)}, Goals=${p.goals ?? "?"}, Assists=${p.assists ?? "?"}`
        )
        .join("\n")}\n\nProvide a brief analytical verdict on their strengths, weaknesses, and which player is best suited for what role. Be concise (3-4 sentences).`;
      const reply = await generateContent({
        system,
        messages: [{ id: "cmp", role: "user", content: prompt, createdAt: Date.now() }],
      });
      setVerdict(reply);
    } catch {
      toast.error("Couldn't generate comparison verdict");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-surface-2 p-5">
      <h3 className="font-display text-base font-semibold text-text">Player Comparison</h3>
      <p className="mt-1 text-xs text-text-sub">Select 2–3 players to compare side-by-side.</p>

      {/* Add player */}
      {players.length < 3 && available.length > 0 && (
        <select
          defaultValue=""
          onChange={(e) => {
            const p = allPlayers.find((pl) => String(pl.id) === e.target.value);
            if (p) onAdd(p);
            e.target.value = "";
          }}
          className="mt-3 h-9 w-full rounded-lg border border-border bg-surface-3 px-2 text-sm text-text focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          aria-label="Add player to comparison"
        >
          <option value="" disabled>
            + Add player…
          </option>
          {available.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {p.name} ({p.position})
            </option>
          ))}
        </select>
      )}

      {/* Selected chips */}
      {players.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {players.map((p, i) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium"
              style={{ borderColor: RADAR_COLORS[i] + "44", color: RADAR_COLORS[i] }}
            >
              {p.name}
              <button
                type="button"
                onClick={() => onRemove(p.id)}
                className="opacity-60 hover:opacity-100 focus:outline-none"
                aria-label={`Remove ${p.name}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Radar */}
      {data.length > 0 && (
        <div className="mt-4">
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis
                dataKey="axis"
                tick={{ fill: "var(--text-sub)", fontSize: 11 }}
                tickLine={false}
              />
              {players.map((p, i) => (
                <Radar
                  key={p.id}
                  name={p.name}
                  dataKey={p.name}
                  stroke={RADAR_COLORS[i]}
                  fill={RADAR_COLORS[i]}
                  fillOpacity={0.14}
                  strokeWidth={1.8}
                />
              ))}
              <Legend
                wrapperStyle={{ fontSize: 11, color: "var(--text-sub)" }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Stat table */}
      {players.length >= 2 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                <th className="py-2 pr-4 text-left text-text-sub font-medium">Stat</th>
                {players.map((p, i) => (
                  <th
                    key={p.id}
                    className="py-2 px-2 text-right font-semibold tabular-nums"
                    style={{ color: RADAR_COLORS[i] }}
                  >
                    {p.name.split(" ").pop()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[
                ["VAEP", (p: Player) => (p.vaep_score ?? p.vaep_rating ?? 0).toFixed(3)],
                ["xG", (p: Player) => (p.xg_contribution ?? 0).toFixed(2)],
                ["Goals", (p: Player) => p.goals ?? "—"],
                ["Assists", (p: Player) => p.assists ?? "—"],
                ["Apps", (p: Player) => p.appearances ?? "—"],
              ].map(([label, fn]) => (
                <tr key={String(label)}>
                  <td className="py-1.5 pr-4 text-text-sub">{String(label)}</td>
                  {players.map((p) => (
                    <td key={p.id} className="py-1.5 px-2 text-right tabular-nums text-text">
                      {(fn as (p: Player) => string | number)(p)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* AI verdict */}
      {players.length >= 2 && (
        <div className="mt-4">
          <button
            type="button"
            onClick={generateVerdict}
            disabled={generating}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-gold px-4 text-sm font-medium text-surface hover:bg-gold/90 disabled:opacity-60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
          >
            {generating ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4 animate-spin" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
                <path d="M21 12a9 9 0 11-6.219-8.56" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            )}
            AI Verdict
          </button>

          {verdict && (
            <div className="mt-3 rounded-xl border border-gold/20 bg-gold/[0.06] px-4 py-3 text-sm text-text leading-relaxed">
              <ReactMarkdown>{verdict}</ReactMarkdown>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ScoutPage() {
  const { data: rawPlayers, loading: loadingPlayers, error: playersError } =
    useFetch<PlayersResponse>("/api/v1/players");
  const allPlayers = useMemo(
    () => (rawPlayers ? normalizePlayers(rawPlayers) : []),
    [rawPlayers]
  );

  const [selectedPlayerId, setSelectedPlayerId] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const [report, setReport] = useState<ScoutReport | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [comparisonPlayers, setComparisonPlayers] = useState<Player[]>([]);
  const [tab, setTab] = useState<"report" | "compare">("report");
  const reportRef = useRef<HTMLDivElement>(null);

  const selectedPlayer = allPlayers.find((p) => String(p.id) === selectedPlayerId) ?? null;

  async function generateReport() {
    if (!selectedPlayer) return;
    setGenerating(true);
    setReport(null);
    try {
      // Try the secured backend scouting endpoint first.
      const res = await api.get(`/api/v1/players/catalog/${selectedPlayer.id}/scouting-report`);
      const data = parseRawReport(selectedPlayer, res.data?.prose ?? "");
      setReport(data);
      addToHistory(data);
    } catch {
      // Fallback: generate with Gemini
      try {
        const system = buildSystemPrompt("en", null);
        const prompt = `Generate a professional scouting report for this football player:\n\nName: ${selectedPlayer.name}\nPosition: ${selectedPlayer.position}\nTeam: ${selectedPlayer.team}${selectedPlayer.league ? `\nLeague: ${selectedPlayer.league}` : ""}${selectedPlayer.age ? `\nAge: ${selectedPlayer.age}` : ""}\nVAEP Score: ${(selectedPlayer.vaep_score ?? selectedPlayer.vaep_rating ?? 0).toFixed(4)}\nxG Contribution: ${(selectedPlayer.xg_contribution ?? 0).toFixed(3)}\nxT Value: ${(selectedPlayer.xt_value ?? 0).toFixed(4)}\nGoals: ${selectedPlayer.goals ?? "N/A"}\nAssists: ${selectedPlayer.assists ?? "N/A"}\nAppearances: ${selectedPlayer.appearances ?? "N/A"}\n\nProvide a detailed scouting report with exactly these 6 sections (use these exact markdown headers):\n## Executive Summary\n## Technical Qualities\n## Physical Profile\n## Tactical Intelligence\n## Weaknesses\n## Scout Recommendation\n\nBe analytical, specific, and professional. Use VAEP/xG/xT metrics meaningfully.`;

        const raw = await generateContent({
          system,
          messages: [{ id: "scout", role: "user", content: prompt, createdAt: Date.now() }],
        });

        const parsed = parseRawReport(selectedPlayer, raw);
        setReport(parsed);
        addToHistory(parsed);
      } catch (err2) {
        const msg = err2 instanceof Error ? err2.message : "Failed to generate report";
        toast.error(msg);
      }
    } finally {
      setGenerating(false);
    }
  }

  function parseRawReport(player: Player, raw: string): ScoutReport {
    const sectionMap: Record<string, keyof ScoutReport["sections"]> = {
      "executive summary": "executive_summary",
      "technical qualities": "technical_qualities",
      "physical profile": "physical_profile",
      "tactical intelligence": "tactical_intelligence",
      "weaknesses": "weaknesses",
      "scout recommendation": "scout_recommendation",
    };

    const sections: ScoutReport["sections"] = {};
    const parts = raw.split(/^##\s+/m);
    for (const part of parts) {
      const lines = part.trim().split("\n");
      const heading = lines[0]?.trim().toLowerCase();
      const body = lines.slice(1).join("\n").trim();
      const key = Object.entries(sectionMap).find(([k]) => heading?.includes(k))?.[1];
      if (key && body) sections[key] = body;
    }

    return {
      player_id: player.id,
      player_name: player.name,
      generated_at: new Date().toISOString(),
      sections,
      raw,
    };
  }

  function addToHistory(r: ScoutReport) {
    const entry: HistoryEntry = {
      id: Math.random().toString(36).slice(2),
      player_id: r.player_id,
      player_name: r.player_name,
      generated_at: r.generated_at ?? new Date().toISOString(),
      summary: r.sections.executive_summary?.slice(0, 120) ?? "",
    };
    setHistory((prev) => [entry, ...prev.slice(0, 19)]);
    setActiveHistoryId(entry.id);
  }

  async function downloadPdf() {
    if (!report) return;
    try {
      const markdown = Object.entries(report.sections)
        .filter(([, value]) => value)
        .map(([key, value]) => `## ${key.replace(/_/g, " ")}\n\n${value}`)
        .join("\n\n");
      const blob = new Blob([markdown || report.raw || ""], {
        type: "text/markdown;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `scout_${report.player_name.replace(/\s+/g, "_")}.md`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Fallback: print the page section
      window.print();
    }
  }

  function shareReport() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => toast.success("Link copied"));
  }

  return (
    <div className="flex gap-6">
      {/* History sidebar */}
      <aside className="hidden xl:flex w-[220px] shrink-0 flex-col rounded-2xl border border-border bg-surface-2 overflow-hidden">
        <div className="border-b border-border px-4 py-3">
          <h2 className="font-display text-sm font-semibold text-text">Report History</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          <HistorySidebar
            entries={history}
            activeId={activeHistoryId}
            onSelect={(e) => {
              setActiveHistoryId(e.id);
            }}
          />
        </div>
      </aside>

      {/* Main */}
      <main className="min-w-0 flex-1">
        {/* Page header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-text">
              AI Scout
            </h1>
            <p className="mt-1 text-sm text-text-sub">
              Generate deep scouting reports powered by VAEP, xG and Gemini AI.
            </p>
          </div>
          {/* Tab switcher */}
          <div
            role="tablist"
            className="inline-flex rounded-xl border border-border bg-surface-2 p-1 gap-1"
          >
            {(["report", "compare"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={[
                  "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40",
                  tab === t ? "bg-gold text-surface" : "text-text-sub hover:text-text",
                ].join(" ")}
              >
                {t === "report" ? (
                  <>
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Report
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 00-3-3.87" />
                      <path d="M16 3.13a4 4 0 010 7.75" />
                    </svg>
                    Compare
                  </>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Report tab */}
        {tab === "report" && (
          <div className="mt-6 space-y-5">
            {/* Player selector + generate */}
            <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-surface-2 p-5">
              <div className="flex-1 min-w-[200px]">
                <label
                  htmlFor="scout-player"
                  className="mb-1.5 block text-xs font-medium text-text-sub"
                >
                  Select Player
                </label>
                {loadingPlayers ? (
                  <Skeleton className="h-10 w-full rounded-xl" />
                ) : playersError ? (
                  <ErrorState message={playersError} compact />
                ) : (
                  <select
                    id="scout-player"
                    value={selectedPlayerId}
                    onChange={(e) => setSelectedPlayerId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-surface-3 px-3 text-sm text-text focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
                  >
                    <option value="">Choose a player…</option>
                    {allPlayers.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.name} — {p.position} ({p.team})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <button
                type="button"
                onClick={generateReport}
                disabled={!selectedPlayerId || generating}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gold px-5 text-sm font-medium text-surface hover:bg-gold/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
              >
                {generating ? (
                  <svg viewBox="0 0 24 24" className="h-4 w-4 animate-spin" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
                    <path d="M21 12a9 9 0 11-6.219-8.56" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                )}
                {generating ? "Generating…" : "Generate Report"}
              </button>
            </div>

            {/* Loading animation */}
            {generating && <PenAnimation />}

            {/* Report */}
            {report && !generating && (
              <div ref={reportRef}>
                {/* Report header */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface-2 px-5 py-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-text">
                      {report.player_name}
                    </h2>
                    {report.generated_at && (
                      <p className="mt-0.5 text-xs text-text-sub">
                        Generated {new Date(report.generated_at).toLocaleString()}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={shareReport}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-3 px-3 text-xs font-medium text-text-sub hover:text-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
                    >
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <circle cx="18" cy="5" r="3" />
                        <circle cx="6" cy="12" r="3" />
                        <circle cx="18" cy="19" r="3" />
                        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                      </svg>
                      Share
                    </button>
                    <button
                      type="button"
                      onClick={downloadPdf}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gold px-3 text-xs font-medium text-surface hover:bg-gold/90 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
                    >
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      Export
                    </button>
                  </div>
                </div>

                {/* Sections */}
                <div className="mt-4 space-y-3">
                  {SECTION_META.map((meta) => (
                    <ReportSection
                      key={meta.key}
                      meta={meta}
                      content={report.sections[meta.key]}
                    />
                  ))}
                </div>

                {/* Raw fallback */}
                {Object.values(report.sections).every((v) => !v) && report.raw && (
                  <div className="mt-4 rounded-xl border border-border bg-surface-2 px-5 py-4">
                    <div className="prose-scout">
                      <ReactMarkdown>{report.raw}</ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Empty state */}
            {!generating && !report && (
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-surface-2 px-6 py-16 text-center">
                <svg viewBox="0 0 24 24" className="h-10 w-10 text-text-sub" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-text">No report yet</p>
                  <p className="mt-1 text-xs text-text-sub">
                    Select a player above and click Generate Report.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Compare tab */}
        {tab === "compare" && (
          <div className="mt-6">
            <ComparisonPanel
              players={comparisonPlayers}
              allPlayers={allPlayers}
              onAdd={(p) => setComparisonPlayers((prev) => [...prev, p].slice(0, 3))}
              onRemove={(id) =>
                setComparisonPlayers((prev) => prev.filter((p) => p.id !== id))
              }
            />
          </div>
        )}
      </main>

      <style jsx global>{`
        .prose-scout {
          color: var(--text);
          font-size: 13.5px;
          line-height: 1.7;
        }
        .prose-scout > *:first-child { margin-top: 0; }
        .prose-scout > *:last-child { margin-bottom: 0; }
        .prose-scout p { margin: 0.5em 0; }
        .prose-scout strong { color: var(--gold); font-weight: 600; }
        .prose-scout ul, .prose-scout ol { padding-left: 1.25em; margin: 0.5em 0; }
        .prose-scout li { margin: 0.25em 0; }
        .prose-scout ul li { list-style: disc; }
        .prose-scout ol li { list-style: decimal; }
        .prose-scout h2, .prose-scout h3 {
          font-family: var(--font-display), system-ui, sans-serif;
          color: var(--text);
          font-weight: 600;
          margin: 0.9em 0 0.4em;
        }
        .prose-scout h2 { font-size: 0.95rem; }
        .prose-scout h3 { font-size: 0.875rem; }
      `}</style>
    </div>
  );
}
