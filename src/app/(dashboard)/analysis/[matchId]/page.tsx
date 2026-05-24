"use client";

import * as Tabs from "@radix-ui/react-tabs";
import { useFetch } from "@/hooks/useFetch";
import { ErrorState } from "@/components/ui/ErrorState";
import { MatchHeader, type MatchSummary } from "@/components/analysis/MatchHeader";
import { OverviewTab } from "@/components/analysis/OverviewTab";
import { MapsTab } from "@/components/analysis/MapsTab";
import { VaepTab } from "@/components/analysis/VaepTab";
import { TacticsTab } from "@/components/analysis/TacticsTab";
import { PlayerSpotlightTab } from "@/components/analysis/PlayerSpotlightTab";
import { AIReportTab } from "@/components/analysis/AIReportTab";

type Props = { params: { matchId: string } };

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "maps", label: "xG + xT Maps" },
  { value: "vaep", label: "VAEP" },
  { value: "tactics", label: "Tactics" },
  { value: "player", label: "Player Spotlight" },
  { value: "report", label: "AI Report" },
] as const;

export default function AnalysisPage({ params }: Props) {
  const { matchId } = params;
  const matchQ = useFetch<MatchSummary>(`/api/v1/matches/${matchId}`);

  return (
    <div className="space-y-6">
      {matchQ.error ? (
        <ErrorState
          title="Couldn't load match"
          message={matchQ.error}
          onRetry={matchQ.retry}
        />
      ) : (
        <MatchHeader match={matchQ.data} loading={matchQ.loading} />
      )}

      <Tabs.Root defaultValue="overview" className="space-y-6">
        <Tabs.List
          aria-label="Match analysis sections"
          className="relative flex flex-wrap gap-1 rounded-xl border border-border bg-surface-2 p-1"
        >
          {TABS.map((t) => (
            <Tabs.Trigger
              key={t.value}
              value={t.value}
              className="
                relative inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-medium
                text-text-sub transition-colors
                hover:text-text
                data-[state=active]:bg-surface-3 data-[state=active]:text-text
                focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40
              "
            >
              {t.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="overview" className="focus:outline-none">
          <OverviewTab matchId={matchId} />
        </Tabs.Content>
        <Tabs.Content value="maps" className="focus:outline-none">
          <MapsTab matchId={matchId} />
        </Tabs.Content>
        <Tabs.Content value="vaep" className="focus:outline-none">
          <VaepTab matchId={matchId} />
        </Tabs.Content>
        <Tabs.Content value="tactics" className="focus:outline-none">
          <TacticsTab matchId={matchId} />
        </Tabs.Content>
        <Tabs.Content value="player" className="focus:outline-none">
          <PlayerSpotlightTab matchId={matchId} />
        </Tabs.Content>
        <Tabs.Content value="report" className="focus:outline-none">
          <AIReportTab matchId={matchId} />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
