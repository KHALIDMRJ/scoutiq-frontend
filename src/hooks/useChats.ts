"use client";

import { useCallback, useEffect, useState } from "react";
import type { ChatMessage, Lang } from "@/lib/gemini";

export type Conversation = {
  id: string;
  title: string;
  matchId?: string | null;
  language: Lang;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
};

const STORAGE_KEY = "scoutiq_chats_v1";

function newId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadAll(): Conversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Conversation[];
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function saveAll(list: Conversation[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* quota exceeded — ignore */
  }
}

export function deriveTitle(msg: string, lang: Lang) {
  const clean = msg.replace(/\s+/g, " ").trim();
  if (!clean) return lang === "fr" ? "Nouvelle conversation" : "New chat";
  if (clean.length <= 42) return clean;
  return clean.slice(0, 40).trimEnd() + "…";
}

export function useChats(defaultLang: Lang = "en") {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const list = loadAll();
    setConversations(list);
    setActiveId(list[0]?.id ?? null);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveAll(conversations);
  }, [conversations, hydrated]);

  const active = conversations.find((c) => c.id === activeId) ?? null;

  const createConversation = useCallback(
    (opts?: { matchId?: string | null; language?: Lang }): Conversation => {
      const now = Date.now();
      const conv: Conversation = {
        id: newId(),
        title: opts?.language === "fr" ? "Nouvelle conversation" : "New chat",
        matchId: opts?.matchId ?? null,
        language: opts?.language ?? defaultLang,
        messages: [],
        createdAt: now,
        updatedAt: now,
      };
      setConversations((prev) => [conv, ...prev]);
      setActiveId(conv.id);
      return conv;
    },
    [defaultLang]
  );

  const deleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (activeId === id) {
          setActiveId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeId]
  );

  const updateActive = useCallback(
    (mut: (c: Conversation) => Conversation) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === activeId ? mut(c) : c))
      );
    },
    [activeId]
  );

  const appendMessage = useCallback(
    (id: string, msg: ChatMessage) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                messages: [...c.messages, msg],
                updatedAt: Date.now(),
                title:
                  c.messages.length === 0 && msg.role === "user"
                    ? deriveTitle(msg.content, c.language)
                    : c.title,
              }
            : c
        )
      );
    },
    []
  );

  const setLanguage = useCallback(
    (id: string, language: Lang) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, language } : c))
      );
    },
    []
  );

  const renameConversation = useCallback(
    (id: string, title: string) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title } : c))
      );
    },
    []
  );

  return {
    hydrated,
    conversations,
    active,
    activeId,
    setActiveId,
    createConversation,
    deleteConversation,
    updateActive,
    appendMessage,
    setLanguage,
    renameConversation,
  };
}
