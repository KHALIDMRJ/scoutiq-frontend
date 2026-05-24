"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type ListenOptions = {
  lang?: string;
  onResult?: (text: string, isFinal: boolean) => void;
  onError?: (err: string) => void;
  onEnd?: () => void;
};

interface SRSEventResult {
  transcript: string;
}
interface SRSResultItem {
  isFinal: boolean;
  0: SRSEventResult;
  length: number;
}
interface SRSEvent extends Event {
  resultIndex: number;
  results: SRSResultItem[] & { length: number };
}
interface SRSErrorEvent extends Event {
  error: string;
  message?: string;
}
interface SRSInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: SRSEvent) => void) | null;
  onerror: ((e: SRSErrorEvent) => void) | null;
  onend: (() => void) | null;
}
type SRSCtor = new () => SRSInstance;

function getRecognitionCtor(): SRSCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SRSCtor;
    webkitSpeechRecognition?: SRSCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useSpeechRecognition() {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const instanceRef = useRef<SRSInstance | null>(null);

  useEffect(() => {
    setSupported(!!getRecognitionCtor());
  }, []);

  const start = useCallback((opts: ListenOptions = {}) => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      opts.onError?.("Speech recognition isn't supported in this browser.");
      return;
    }
    // Abort any existing
    if (instanceRef.current) {
      try {
        instanceRef.current.abort();
      } catch {
        /* noop */
      }
    }
    const rec = new Ctor();
    rec.lang = opts.lang ?? "en-US";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (e) => {
      let interim = "";
      let finalText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      if (finalText) opts.onResult?.(finalText, true);
      else if (interim) opts.onResult?.(interim, false);
    };
    rec.onerror = (e) => {
      opts.onError?.(e.error || "Speech recognition error");
    };
    rec.onend = () => {
      setListening(false);
      opts.onEnd?.();
    };

    instanceRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch (err) {
      opts.onError?.(
        err instanceof Error ? err.message : "Couldn't start microphone"
      );
    }
  }, []);

  const stop = useCallback(() => {
    try {
      instanceRef.current?.stop();
    } catch {
      /* noop */
    }
    setListening(false);
  }, []);

  return { supported, listening, start, stop };
}

export function useSpeechSynthesis() {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setSupported(
      typeof window !== "undefined" && "speechSynthesis" in window
    );
  }, []);

  const speak = useCallback(
    (text: string, opts?: { lang?: string }) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window))
        return;
      try {
        window.speechSynthesis.cancel();
        // Strip markdown for cleaner speech
        const clean = text
          .replace(/```[\s\S]*?```/g, "")
          .replace(/`([^`]+)`/g, "$1")
          .replace(/\*\*([^*]+)\*\*/g, "$1")
          .replace(/\*([^*]+)\*/g, "$1")
          .replace(/#+\s/g, "")
          .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
          .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
          .replace(/[>\-]\s/g, "")
          .trim();
        if (!clean) return;
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = opts?.lang ?? "en-US";
        utter.rate = 1;
        utter.pitch = 1;
        utter.onstart = () => setSpeaking(true);
        utter.onend = () => setSpeaking(false);
        utter.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utter);
      } catch {
        /* ignore */
      }
    },
    []
  );

  const cancel = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
  }, []);

  return { supported, speaking, speak, cancel };
}
