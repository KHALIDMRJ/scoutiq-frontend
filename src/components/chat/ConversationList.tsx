"use client";

import type { Conversation } from "@/hooks/useChats";
import type { Lang } from "@/lib/gemini";

type Props = {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  language: Lang;
};

function relativeDay(ts: number, lang: Lang) {
  const now = Date.now();
  const diff = now - ts;
  const day = 24 * 60 * 60 * 1000;
  if (diff < day) return lang === "fr" ? "Aujourd'hui" : "Today";
  if (diff < 2 * day) return lang === "fr" ? "Hier" : "Yesterday";
  if (diff < 7 * day)
    return lang === "fr"
      ? `Il y a ${Math.floor(diff / day)} j`
      : `${Math.floor(diff / day)}d ago`;
  return new Date(ts).toLocaleDateString();
}

export function ConversationList({
  conversations,
  activeId,
  onSelect,
  onCreate,
  onDelete,
  language,
}: Props) {
  return (
    <aside
      className="flex h-full flex-col border-r border-border bg-surface-2"
      aria-label="Conversation history"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-4">
        <h2 className="font-display text-sm font-semibold text-text">
          {language === "fr" ? "Conversations" : "Conversations"}
        </h2>
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gold px-2.5 text-xs font-medium text-surface hover:bg-gold/90 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-2"
          aria-label={language === "fr" ? "Nouvelle conversation" : "New chat"}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden>
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          {language === "fr" ? "Nouvelle" : "New"}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2">
        {conversations.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-text-sub">
            {language === "fr"
              ? "Aucune conversation. Commencez par poser une question."
              : "No chats yet. Start with a question."}
          </div>
        ) : (
          <ul className="space-y-1">
            {conversations.map((c) => {
              const isActive = c.id === activeId;
              const preview =
                c.messages[c.messages.length - 1]?.content ??
                (language === "fr" ? "Démarrer la conversation" : "Start the chat");
              return (
                <li key={c.id}>
                  <div
                    className={[
                      "group relative rounded-lg transition-colors",
                      isActive ? "bg-surface-3" : "hover:bg-surface-3/60",
                    ].join(" ")}
                  >
                    <button
                      type="button"
                      onClick={() => onSelect(c.id)}
                      aria-current={isActive ? "true" : undefined}
                      className="block w-full px-3 py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 rounded-lg"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-sm font-medium ${
                            isActive ? "text-text" : "text-text"
                          }`}
                        >
                          {c.title}
                        </p>
                        <span className="shrink-0 text-[10px] text-text-sub tabular-nums">
                          {relativeDay(c.updatedAt, language)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-text-sub">
                        {preview}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className="inline-flex items-center rounded bg-surface-2 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-text-sub ring-1 ring-border">
                          {c.language === "fr" ? "FR" : "EN"}
                        </span>
                        {c.matchId && (
                          <span
                            className="inline-flex items-center gap-1 rounded bg-gold/10 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-gold ring-1 ring-gold/20"
                            title={`Match ${c.matchId}`}
                          >
                            <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="currentColor" aria-hidden>
                              <circle cx="12" cy="12" r="9" />
                            </svg>
                            Match
                          </span>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(c.id);
                      }}
                      aria-label={
                        language === "fr"
                          ? "Supprimer la conversation"
                          : "Delete conversation"
                      }
                      className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-md text-text-sub opacity-0 transition-all hover:bg-surface-2 hover:text-danger focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 group-hover:opacity-100"
                    >
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                        <path d="M10 11v6M14 11v6" />
                      </svg>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </nav>
    </aside>
  );
}

export default ConversationList;
