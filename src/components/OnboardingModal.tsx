"use client";

import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";

const STORAGE_KEY = "scoutiq_onboarded";

const STEPS = [
  {
    step: 1,
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
    title: "Upload your first match",
    body: "Drop a StatsBomb-style CSV or Parquet file. ScoutIQ validates, parses, and runs xG, xT, and VAEP models in seconds.",
    cta: "Go to Upload",
    href: "/upload",
  },
  {
    step: 2,
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M9 21V9" />
      </svg>
    ),
    title: "Explore the AI analysis",
    body: "Navigate to My Matches after upload. Six tabs reveal xG timelines, xT heatmaps, VAEP rankings, formation trees, and AI tactical reports.",
    cta: "Explore Analysis",
    href: "/analysis",
  },
  {
    step: 3,
    icon: (
      <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
      </svg>
    ),
    title: "Chat with your data",
    body: "Open AI Chat and ask anything — \"Who had the highest VAEP?\" or \"Explain the xT map for the home team.\" Bilingual: English and French.",
    cta: "Open AI Chat",
    href: "/chat",
  },
];

export function OnboardingModal() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!localStorage.getItem(STORAGE_KEY)) {
      // Delay slightly so the dashboard renders first
      const t = setTimeout(() => setOpen(true), 800);
      return () => clearTimeout(t);
    }
  }, []);

  function complete() {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, "1");
    }
    setOpen(false);
  }

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <Dialog.Root open={open} onOpenChange={(v) => { if (!v) complete(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm data-[state=open]:animate-[fadeIn_200ms_ease]" />
        <Dialog.Content
          className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl data-[state=open]:animate-[slideUp_250ms_ease]"
          aria-describedby="onboarding-desc"
        >
          {/* Progress dots */}
          <div className="flex items-center justify-center gap-2 mb-6">
            {STEPS.map((s, i) => (
              <button
                key={s.step}
                type="button"
                onClick={() => setStep(i)}
                aria-label={`Step ${s.step}`}
                className={[
                  "h-1.5 rounded-full transition-all",
                  i === step ? "w-6 bg-gold" : "w-1.5 bg-surface-3 hover:bg-surface-3/80",
                ].join(" ")}
              />
            ))}
          </div>

          {/* Icon */}
          <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-2xl bg-gold/10 text-gold ring-1 ring-gold/25">
            {current.icon}
          </div>

          {/* Content */}
          <div className="mt-5 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold mb-2">
              Step {current.step} of {STEPS.length}
            </p>
            <Dialog.Title className="font-display text-xl font-bold text-text">
              {current.title}
            </Dialog.Title>
            <p id="onboarding-desc" className="mt-3 text-sm leading-relaxed text-text-sub">
              {current.body}
            </p>
          </div>

          {/* Actions */}
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={complete}
              className="flex-1 h-10 rounded-xl border border-border bg-surface-2 text-sm text-text-sub hover:text-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
            >
              Skip tour
            </button>
            {isLast ? (
              <Link
                href={current.href}
                onClick={complete}
                className="flex-1 inline-flex h-10 items-center justify-center rounded-xl bg-gold text-sm font-semibold text-surface hover:bg-gold/90 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
              >
                {current.cta}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="flex-1 h-10 rounded-xl bg-gold text-sm font-semibold text-surface hover:bg-gold/90 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
              >
                Next
              </button>
            )}
          </div>

          <style jsx global>{`
            @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
          `}</style>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
