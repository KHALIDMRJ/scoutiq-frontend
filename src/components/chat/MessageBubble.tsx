"use client";

import ReactMarkdown from "react-markdown";
import { useState } from "react";
import { ScoutAvatar } from "./ScoutAvatar";
import type { ChatMessage } from "@/lib/gemini";

type Props = {
  message: ChatMessage;
  onSpeak?: (text: string) => void;
  ttsAvailable?: boolean;
};

function timeAgo(ts: number) {
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function MessageBubble({ message, onSpeak, ttsAvailable }: Props) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* noop */
    }
  }

  return (
    <li
      className={`group flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      {!isUser && (
        <div className="shrink-0 pt-1">
          <ScoutAvatar size={36} />
        </div>
      )}

      <div className={`flex max-w-[min(85%,_640px)] flex-col ${isUser ? "items-end" : "items-start"}`}>
        <div
          className={[
            "rounded-2xl px-4 py-3 text-sm leading-relaxed",
            isUser
              ? "bg-gold text-surface rounded-tr-md"
              : "bg-surface-2 text-text border border-border rounded-tl-md",
          ].join(" ")}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap font-medium">{message.content}</p>
          ) : (
            <div className="prose-scoutiq-msg">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}
        </div>

        <div
          className={`mt-1 flex items-center gap-2 text-[11px] text-text-sub opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 ${
            isUser ? "flex-row-reverse" : ""
          }`}
        >
          <span className="tabular-nums">{timeAgo(message.createdAt)}</span>
          <span aria-hidden>·</span>
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-1 hover:text-text transition-colors focus:outline-none focus-visible:text-gold"
            aria-label="Copy message"
          >
            {copied ? (
              <>
                <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M3 8.5L6.5 12L13 5" />
                </svg>
                Copied
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect x="9" y="9" width="13" height="13" rx="2" />
                  <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                </svg>
                Copy
              </>
            )}
          </button>
          {!isUser && ttsAvailable && onSpeak && (
            <>
              <span aria-hidden>·</span>
              <button
                type="button"
                onClick={() => onSpeak(message.content)}
                className="inline-flex items-center gap-1 hover:text-text transition-colors focus:outline-none focus-visible:text-gold"
                aria-label="Read aloud"
              >
                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.5 8.5a5 5 0 010 7" />
                </svg>
                Listen
              </button>
            </>
          )}
        </div>
      </div>

      <style jsx global>{`
        .prose-scoutiq-msg {
          color: var(--text);
          font-size: 14px;
          line-height: 1.65;
        }
        .prose-scoutiq-msg > *:first-child { margin-top: 0; }
        .prose-scoutiq-msg > *:last-child { margin-bottom: 0; }
        .prose-scoutiq-msg p { margin: 0.5em 0; }
        .prose-scoutiq-msg h1,
        .prose-scoutiq-msg h2,
        .prose-scoutiq-msg h3 {
          font-family: var(--font-display), system-ui, sans-serif;
          color: var(--text);
          margin: 0.9em 0 0.4em;
          line-height: 1.25;
        }
        .prose-scoutiq-msg h1 { font-size: 1.05rem; font-weight: 600; }
        .prose-scoutiq-msg h2 { font-size: 1rem; font-weight: 600; }
        .prose-scoutiq-msg h3 { font-size: 0.95rem; font-weight: 600; }
        .prose-scoutiq-msg ul, .prose-scoutiq-msg ol {
          padding-left: 1.25em;
          margin: 0.5em 0;
        }
        .prose-scoutiq-msg li { margin: 0.2em 0; }
        .prose-scoutiq-msg ul li { list-style: disc; }
        .prose-scoutiq-msg ol li { list-style: decimal; }
        .prose-scoutiq-msg strong { color: var(--gold); font-weight: 600; }
        .prose-scoutiq-msg code {
          background: var(--surface-3);
          padding: 0.1em 0.35em;
          border-radius: 4px;
          font-size: 0.85em;
          color: var(--gold);
        }
        .prose-scoutiq-msg pre {
          background: var(--surface-3);
          padding: 0.75em;
          border-radius: 8px;
          overflow-x: auto;
          margin: 0.6em 0;
        }
        .prose-scoutiq-msg pre code { background: transparent; padding: 0; color: var(--text); }
        .prose-scoutiq-msg blockquote {
          border-left: 3px solid var(--gold);
          padding-left: 0.8em;
          color: var(--text-sub);
          margin: 0.6em 0;
        }
        .prose-scoutiq-msg a {
          color: var(--gold);
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        .prose-scoutiq-msg table {
          width: 100%;
          border-collapse: collapse;
          margin: 0.6em 0;
          font-size: 0.85em;
        }
        .prose-scoutiq-msg th, .prose-scoutiq-msg td {
          border: 1px solid var(--border);
          padding: 0.35em 0.55em;
          text-align: left;
        }
        .prose-scoutiq-msg th { background: var(--surface-3); font-weight: 600; }
      `}</style>
    </li>
  );
}

export function TypingBubble() {
  return (
    <li className="flex gap-3">
      <div className="shrink-0 pt-1">
        <ScoutAvatar size={36} />
      </div>
      <div className="rounded-2xl rounded-tl-md border border-border bg-surface-2 px-4 py-3.5">
        <span className="sr-only">ScoutIQ is typing</span>
        <span aria-hidden className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="block h-1.5 w-1.5 rounded-full bg-text-sub"
              style={{
                animation: `dotPulse 1.2s ease-in-out ${i * 0.15}s infinite`,
              }}
            />
          ))}
        </span>
        <style jsx>{`
          @keyframes dotPulse {
            0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
            30% { transform: translateY(-3px); opacity: 1; }
          }
        `}</style>
      </div>
    </li>
  );
}

export default MessageBubble;
