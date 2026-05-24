"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { api } from "@/lib/api";
import {
  buildSystemPrompt,
  generateContent,
  type ChatMessage,
  type Lang,
  type MatchContext,
} from "@/lib/gemini";
import { useChats } from "@/hooks/useChats";
import { useSpeechSynthesis } from "@/hooks/useSpeech";
import { ConversationList } from "@/components/chat/ConversationList";
import { MessageBubble, TypingBubble } from "@/components/chat/MessageBubble";
import { ChatInput } from "@/components/chat/ChatInput";
import { EmptyState } from "@/components/chat/EmptyState";
import { ScoutAvatar } from "@/components/chat/ScoutAvatar";

function newMsg(role: "user" | "assistant", content: string): ChatMessage {
  return {
    id: Math.random().toString(36).slice(2),
    role,
    content,
    createdAt: Date.now(),
  };
}

const SR_LOCALE: Record<Lang, string> = { en: "en-US", fr: "fr-FR" };

function ChatPageInner() {
  const params = useSearchParams();
  const matchId = params?.get("matchId") || null;

  const chats = useChats("en");
  const tts = useSpeechSynthesis();
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [pending, setPending] = useState(false);
  const [matchCtx, setMatchCtx] = useState<MatchContext | null>(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // After hydration: bootstrap a conversation, or sync to URL matchId
  useEffect(() => {
    if (!chats.hydrated) return;
    if (chats.conversations.length === 0) {
      chats.createConversation({ matchId, language: "en" });
      return;
    }
    if (matchId && chats.active && chats.active.matchId !== matchId) {
      const existing = chats.conversations.find((c) => c.matchId === matchId);
      if (existing) chats.setActiveId(existing.id);
      else
        chats.createConversation({
          matchId,
          language: chats.active.language,
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chats.hydrated, matchId]);

  // Fetch match context for active conversation
  useEffect(() => {
    const activeMatchId = chats.active?.matchId ?? matchId;
    if (!activeMatchId) {
      setMatchCtx(null);
      return;
    }
    let cancelled = false;
    setMatchLoading(true);
    (async () => {
      try {
        const [matchRes, overviewRes] = await Promise.allSettled([
          api.get(`/api/v1/matches/${activeMatchId}`),
          api.get(`/api/v1/matches/${activeMatchId}/overview`),
        ]);
        if (cancelled) return;
        const m =
          matchRes.status === "fulfilled" ? matchRes.value.data ?? {} : {};
        const o =
          overviewRes.status === "fulfilled"
            ? overviewRes.value.data ?? {}
            : {};
        setMatchCtx({
          matchId: activeMatchId,
          home_team: m.home_team ?? o.home_team,
          away_team: m.away_team ?? o.away_team,
          home_score: m.home_score,
          away_score: m.away_score,
          competition: m.competition,
          date: m.date,
          xg_home: o.xg_home,
          xg_away: o.xg_away,
          possession_home: o.possession_home,
          possession_away: o.possession_away,
          total_actions: o.total_actions,
          summary: o.summary,
        });
      } catch {
        if (!cancelled) setMatchCtx({ matchId: activeMatchId });
      } finally {
        if (!cancelled) setMatchLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [chats.active?.matchId, matchId]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats.active?.messages.length, pending]);

  // Stop speaking when leaving / switching
  useEffect(() => {
    return () => {
      tts.cancel();
    };
  }, [chats.activeId, tts]);

  const active = chats.active;
  const lang: Lang = active?.language ?? "en";

  const matchLabel = useMemo(() => {
    if (!matchCtx?.home_team || !matchCtx?.away_team) return undefined;
    return `${matchCtx.home_team} vs ${matchCtx.away_team}`;
  }, [matchCtx]);

  const handleSend = useCallback(
    async (text: string) => {
      if (!active || pending) return;
      const userMsg = newMsg("user", text);
      chats.appendMessage(active.id, userMsg);

      const history = [...active.messages, userMsg];
      setPending(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const system = buildSystemPrompt(lang, matchCtx);
        const reply = await generateContent({
          system,
          messages: history,
          signal: controller.signal,
        });
        chats.appendMessage(active.id, newMsg("assistant", reply));
        if (ttsEnabled) tts.speak(reply, { lang: SR_LOCALE[lang] });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Couldn't reach the AI";
        toast.error(message);
        chats.appendMessage(
          active.id,
          newMsg(
            "assistant",
            lang === "fr"
              ? `Je n'ai pas pu obtenir de réponse. ${message}`
              : `I couldn't get a response. ${message}`
          )
        );
      } finally {
        setPending(false);
        abortRef.current = null;
      }
    },
    [active, chats, lang, matchCtx, pending, tts, ttsEnabled]
  );

  const handleCreate = () => {
    chats.createConversation({
      matchId: active?.matchId ?? matchId,
      language: lang,
    });
    tts.cancel();
  };

  return (
    <div className="-my-8 sm:-my-10 -mx-6 sm:-mx-8 h-dvh lg:h-dvh">
      <div className="flex h-full overflow-hidden">
        {/* History */}
        <div className="hidden lg:flex w-[300px] shrink-0">
          <ConversationList
            conversations={chats.conversations}
            activeId={chats.activeId}
            onSelect={(id) => {
              chats.setActiveId(id);
              tts.cancel();
            }}
            onCreate={handleCreate}
            onDelete={chats.deleteConversation}
            language={lang}
          />
        </div>

        {/* Chat */}
        <main className="flex h-full min-w-0 flex-1 flex-col">
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <ScoutAvatar size={36} />
              <div className="min-w-0">
                <h1 className="font-display text-base font-semibold text-text">
                  ScoutIQ
                </h1>
                <p className="flex items-center gap-1.5 text-xs text-text-sub">
                  <span
                    aria-hidden
                    className="inline-flex h-1.5 w-1.5 rounded-full bg-success animate-pulse"
                  />
                  {lang === "fr" ? "Analyste prêt" : "Analyst online"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {matchCtx?.matchId ? (
                <Link
                  href={`/analysis/${matchCtx.matchId}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gold/30 bg-gold/[0.06] px-3 text-xs font-medium text-gold hover:bg-gold/10 transition-colors"
                  title={matchLabel}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 3v18M3 12h18" />
                  </svg>
                  <span className="max-w-[180px] truncate">
                    {matchLoading
                      ? lang === "fr"
                        ? "Chargement du match…"
                        : "Loading match…"
                      : matchLabel ?? "Match"}
                  </span>
                </Link>
              ) : (
                <Link
                  href="/analysis"
                  className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-3 text-xs font-medium text-text-sub hover:text-text transition-colors"
                >
                  {lang === "fr" ? "Joindre un match" : "Attach a match"}
                </Link>
              )}
              <button
                type="button"
                onClick={handleCreate}
                className="lg:hidden inline-flex h-9 items-center gap-1.5 rounded-lg bg-gold px-3 text-xs font-medium text-surface hover:bg-gold/90 transition-colors"
              >
                {lang === "fr" ? "Nouvelle" : "New"}
              </button>
            </div>
          </header>

          {/* Messages */}
          <section
            className="relative flex-1 overflow-y-auto"
            aria-live="polite"
            aria-busy={pending || undefined}
          >
            {!active || active.messages.length === 0 ? (
              <EmptyState
                language={lang}
                matchLoaded={!!matchCtx?.matchId}
                matchLabel={matchLabel}
                onPick={(q) => handleSend(q)}
              />
            ) : (
              <ul className="mx-auto max-w-3xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
                {active.messages.map((m) => (
                  <MessageBubble
                    key={m.id}
                    message={m}
                    ttsAvailable={tts.supported}
                    onSpeak={(text) => tts.speak(text, { lang: SR_LOCALE[lang] })}
                  />
                ))}
                {pending && <TypingBubble />}
                <div ref={messagesEndRef} />
              </ul>
            )}
          </section>

          {/* Input */}
          <ChatInput
            language={lang}
            onLanguageChange={(l) => active && chats.setLanguage(active.id, l)}
            ttsEnabled={ttsEnabled}
            ttsSupported={tts.supported}
            onTtsToggle={(v) => {
              setTtsEnabled(v);
              if (!v) tts.cancel();
            }}
            onSend={handleSend}
            disabled={!active}
            busy={pending}
          />
        </main>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-text-sub">Loading chat…</div>
      }
    >
      <ChatPageInner />
    </Suspense>
  );
}
