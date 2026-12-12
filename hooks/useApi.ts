"use client";

import { useCallback, useEffect, useState } from "react";
import type { Meta } from "@/types";

export class ApiClientError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields?: Record<string, string[] | undefined>,
  ) {
    super(message);
  }
}

/** Thin wrapper over fetch: sends/receives JSON, throws ApiClientError, redirects to /login on 401. */
export async function api<T = unknown>(
  url: string,
  opts: { method?: string; body?: unknown } = {},
): Promise<{ data: T; meta?: Meta }> {
  const res = await fetch(url, {
    method: opts.method ?? "GET",
    headers: opts.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const json = await res.json().catch(() => null);
  if (res.status === 401 && typeof window !== "undefined" && !url.startsWith("/api/auth/")) {
    window.location.href = "/login";
  }
  if (!res.ok || !json?.success) {
    throw new ApiClientError(json?.error?.message ?? "Request failed. Please try again.", res.status, json?.error?.fields);
  }
  return { data: json.data as T, meta: json.meta as Meta | undefined };
}

interface State<T> {
  data?: T;
  meta?: Meta;
  error?: string;
  loading: boolean;
}

/** GET a URL on mount and whenever it changes. Keeps previous data visible while reloading. */
export function useFetch<T = unknown>(url: string | null) {
  const [state, setState] = useState<State<T>>({ loading: url !== null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (url === null) {
      setState({ loading: false });
      return;
    }
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    api<T>(url)
      .then((r) => alive && setState({ data: r.data, meta: r.meta, loading: false }))
      .catch((e: Error) => alive && setState((s) => ({ ...s, error: e.message, loading: false })));
    return () => {
      alive = false;
    };
  }, [url, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

export function useDebounce<T>(value: T, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export function useCountUp(target: number, duration = 900) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setN(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return n;
}
