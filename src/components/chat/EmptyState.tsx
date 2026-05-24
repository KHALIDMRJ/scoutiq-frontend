"use client";

import { ScoutAvatar } from "./ScoutAvatar";
import { SUGGESTIONS_MIXED } from "@/lib/gemini";
import type { Lang } from "@/lib/gemini";

type Props = {
  language: Lang;
  matchLoaded: boolean;
  matchLabel?: string;
  onPick: (q: string) => void;
};

export function EmptyState({ language, matchLoaded, matchLabel, onPick }: Props) {
  return (
    <div className="flex flex-1 items-center justify-center px-6 py-10">
      <div className="w-full max-w-2xl text-center">
        <div className="mx-auto inline-flex">
          <ScoutAvatar size={64} />
        </div>
        <h2 className="mt-5 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-text">
          {language === "fr" ? "Demande à ScoutIQ" : "Ask ScoutIQ"}
        </h2>
        <p className="mt-2 text-sm text-text-sub max-w-md mx-auto">
          {matchLoaded
            ? language === "fr"
              ? `Je suis prêt à analyser ${matchLabel ?? "ce match"} — xG, xT, VAEP, tactique. Pose ta question.`
              : `I'm ready to break down ${matchLabel ?? "this match"} — xG, xT, VAEP, tactics. Ask away.`
            : language === "fr"
            ? "Ouvre un match pour activer le contexte tactique, ou pose une question générale."
            : "Open a match to unlock tactical context, or ask anything about football analytics."}
        </p>

        <ul className="mt-7 grid grid-cols-1 gap-2 sm:grid-cols-2 text-left">
          {SUGGESTIONS_MIXED.map((q, i) => (
            <li key={q}>
              <button
                type="button"
                onClick={() => onPick(q)}
                className="group flex w-full items-start gap-3 rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm text-text transition-all hover:border-gold/40 hover:bg-surface-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
                style={{
                  animation: `fadeUp 0.35s ease-out ${i * 50}ms both`,
                }}
              >
                <span
                  aria-hidden
                  className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-surface-3 text-text-sub ring-1 ring-border transition-colors group-hover:bg-gold/10 group-hover:text-gold group-hover:ring-gold/30"
                >
                  <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </span>
                <span className="line-clamp-2 leading-snug">{q}</span>
              </button>
            </li>
          ))}
        </ul>

        <style jsx>{`
          @keyframes fadeUp {
            from { opacity: 0; transform: translateY(8px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </div>
    </div>
  );
}

export default EmptyState;
