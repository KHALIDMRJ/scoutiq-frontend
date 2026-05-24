"use client";

import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/gemini";
import { useSpeechRecognition } from "@/hooks/useSpeech";

type Props = {
  language: Lang;
  onLanguageChange: (l: Lang) => void;
  ttsEnabled: boolean;
  ttsSupported: boolean;
  onTtsToggle: (v: boolean) => void;
  onSend: (text: string) => void;
  disabled?: boolean;
  busy?: boolean;
};

const PLACEHOLDER: Record<Lang, string> = {
  en: "Ask anything about this match…",
  fr: "Posez votre question sur ce match…",
};

const LANG_LABEL: Record<Lang, string> = { en: "EN", fr: "FR" };
const LOCALE: Record<Lang, string> = { en: "en-US", fr: "fr-FR" };

export function ChatInput({
  language,
  onLanguageChange,
  ttsEnabled,
  ttsSupported,
  onTtsToggle,
  onSend,
  disabled,
  busy,
}: Props) {
  const [value, setValue] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);
  const recognition = useSpeechRecognition();

  // Autosize
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, [value]);

  function handleSend() {
    const t = value.trim();
    if (!t || disabled || busy) return;
    onSend(t);
    setValue("");
  }

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function toggleMic() {
    if (recognition.listening) {
      recognition.stop();
      return;
    }
    recognition.start({
      lang: LOCALE[language],
      onResult: (text, isFinal) => {
        setValue((prev) => {
          if (isFinal) {
            const base = prev.trim();
            return base ? `${base} ${text}` : text;
          }
          return prev;
        });
      },
      onError: () => {
        /* surface via toast in caller if desired; we just stop */
      },
    });
  }

  return (
    <div className="border-t border-border bg-surface px-4 py-3 sm:px-6 sm:py-4">
      <div className="mx-auto max-w-3xl">
        <div className="relative rounded-2xl border border-border bg-surface-2 transition-colors focus-within:border-gold/50 focus-within:ring-2 focus-within:ring-gold/20">
          <label htmlFor="chat-input" className="sr-only">
            {PLACEHOLDER[language]}
          </label>
          <textarea
            ref={taRef}
            id="chat-input"
            rows={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKey}
            placeholder={PLACEHOLDER[language]}
            disabled={disabled}
            className="block w-full resize-none bg-transparent px-4 pt-3.5 pb-12 text-sm text-text placeholder:text-text-sub/70 focus:outline-none disabled:opacity-60"
          />

          {/* Toolbar */}
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {/* Language toggle */}
              <div
                role="radiogroup"
                aria-label="Language"
                className="inline-flex rounded-lg border border-border bg-surface-3 p-0.5"
              >
                {(["en", "fr"] as Lang[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    role="radio"
                    aria-checked={language === l}
                    onClick={() => onLanguageChange(l)}
                    className={[
                      "inline-flex h-7 w-9 items-center justify-center rounded-md text-[11px] font-semibold transition-colors",
                      "focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40",
                      language === l
                        ? "bg-gold text-surface"
                        : "text-text-sub hover:text-text",
                    ].join(" ")}
                    title={l === "en" ? "English" : "Français"}
                  >
                    {LANG_LABEL[l]}
                  </button>
                ))}
              </div>

              {/* TTS toggle */}
              {ttsSupported && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={ttsEnabled}
                  onClick={() => onTtsToggle(!ttsEnabled)}
                  className={[
                    "ml-1 inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition-colors",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40",
                    ttsEnabled
                      ? "border-gold/30 bg-gold/10 text-gold"
                      : "border-border bg-surface-3 text-text-sub hover:text-text",
                  ].join(" ")}
                  aria-label={
                    ttsEnabled ? "Voice reply on" : "Voice reply off"
                  }
                  title={ttsEnabled ? "Voice reply on" : "Voice reply off"}
                >
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    {ttsEnabled ? (
                      <>
                        <path d="M15.54 8.46a5 5 0 010 7.07" />
                        <path d="M19.07 4.93a10 10 0 010 14.14" />
                      </>
                    ) : (
                      <line x1="22" y1="9" x2="16" y2="15" />
                    )}
                    {!ttsEnabled && <line x1="16" y1="9" x2="22" y2="15" />}
                  </svg>
                  TTS
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">
              {/* Mic */}
              {recognition.supported && (
                <button
                  type="button"
                  onClick={toggleMic}
                  disabled={disabled}
                  aria-pressed={recognition.listening}
                  aria-label={
                    recognition.listening
                      ? language === "fr"
                        ? "Arrêter le micro"
                        : "Stop microphone"
                      : language === "fr"
                      ? "Démarrer le micro"
                      : "Start microphone"
                  }
                  className={[
                    "relative grid h-9 w-9 place-items-center rounded-lg transition-colors",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40",
                    recognition.listening
                      ? "bg-danger text-white"
                      : "bg-surface-3 text-text-sub hover:text-text",
                    "disabled:opacity-50",
                  ].join(" ")}
                >
                  {recognition.listening && (
                    <span
                      aria-hidden
                      className="absolute inset-0 rounded-lg ring-2 ring-danger/40 animate-pulse"
                    />
                  )}
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <rect x="9" y="2" width="6" height="12" rx="3" />
                    <path d="M19 10v1a7 7 0 01-14 0v-1" />
                    <line x1="12" y1="19" x2="12" y2="22" />
                    <line x1="8" y1="22" x2="16" y2="22" />
                  </svg>
                </button>
              )}

              {/* Send */}
              <button
                type="button"
                onClick={handleSend}
                disabled={disabled || busy || !value.trim()}
                aria-label={language === "fr" ? "Envoyer" : "Send"}
                className={[
                  "inline-flex h-9 items-center gap-1.5 rounded-lg bg-gold px-3 text-sm font-medium text-surface transition-all",
                  "shadow-[0_6px_18px_-8px_rgba(240,180,41,0.6)]",
                  "hover:bg-gold/90 active:scale-[0.98]",
                  "disabled:opacity-50 disabled:shadow-none disabled:cursor-not-allowed",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-2",
                ].join(" ")}
              >
                {busy ? (
                  <svg viewBox="0 0 24 24" className="h-4 w-4 animate-spin" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
                    <path d="M21 12a9 9 0 11-6.219-8.56" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        <p className="mt-2 px-1 text-[11px] text-text-sub">
          {language === "fr" ? (
            <>
              <kbd className="kbd">Entrée</kbd> envoyer ·{" "}
              <kbd className="kbd">Maj + Entrée</kbd> nouvelle ligne
            </>
          ) : (
            <>
              <kbd className="kbd">Enter</kbd> to send ·{" "}
              <kbd className="kbd">Shift + Enter</kbd> for new line
            </>
          )}
        </p>

        <style jsx>{`
          .kbd {
            display: inline-block;
            border: 1px solid var(--border);
            border-bottom-width: 2px;
            border-radius: 4px;
            padding: 0 4px;
            font-size: 10px;
            font-family: ui-monospace, SFMono-Regular, monospace;
            color: var(--text);
            background: var(--surface-2);
          }
        `}</style>
      </div>
    </div>
  );
}

export default ChatInput;
