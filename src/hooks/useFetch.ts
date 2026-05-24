"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { api, extractErrorMessage } from "@/lib/api";

type State<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
};

export function useFetch<T>(path: string | null, deps: unknown[] = []) {
  const [state, setState] = useState<State<T>>({
    data: null,
    error: null,
    loading: !!path,
  });
  const reloadKey = useRef(0);

  const run = useCallback(() => {
    if (!path) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    const controller = new AbortController();
    api
      .get<T>(path, { signal: controller.signal })
      .then((res) =>
        setState({ data: res.data, loading: false, error: null })
      )
      .catch((err) => {
        if (axios.isCancel(err) || err?.name === "CanceledError") return;
        setState({ data: null, loading: false, error: extractErrorMessage(err) || "Request failed" });
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, reloadKey.current]);

  useEffect(() => {
    const teardown = run();
    return teardown;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);

  const retry = useCallback(() => {
    reloadKey.current += 1;
    run();
  }, [run]);

  return { ...state, retry };
}
