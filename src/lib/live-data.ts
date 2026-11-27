// Client-side helpers for hitting our public data proxies.
import { useEffect, useState } from "react";

export type LiveQuote = {
  symbol: string;
  name?: string;
  price: number;
  change: number;
  changePct: number;
  prevClose: number;
  high?: number;
  low?: number;
  volume?: number;
  source?: "NSE" | "Yahoo Finance";
  asOf?: string;
};

export type Candle = { t: number; o: number; h: number; l: number; c: number; v: number };
export type ChartResp = {
  meta: {
    symbol: string; name?: string; prevClose?: number; price?: number;
    exchange?: string; currency?: string; high52?: number; low52?: number;
  } | null;
  candles: Candle[];
  ts: number;
  source?: string;
  asOf?: string;
};

// Add .NS suffix if the user gave a bare NSE symbol.
export function nseify(sym: string): string {
  if (sym.includes(".")) return sym;
  return `${sym}.NS`;
}
export function stripExch(sym: string): string {
  return sym.replace(/\.(NS|BO)$/i, "");
}

async function jsonGet<T>(url: string, signal?: AbortSignal): Promise<T> {
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  return (await r.json()) as T;
}

/** Poll batch quotes for a fixed universe. */
export function useLiveQuotes(symbols: string[], intervalMs = 3000) {
  const [data, setData] = useState<Record<string, LiveQuote>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!symbols.length) return;
    const key = symbols.join(",");
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const run = async () => {
      try {
        const j = await jsonGet<{ quotes: LiveQuote[] }>(`/api/public/quote?symbols=${encodeURIComponent(key)}`);
        if (cancelled) return;
        const map: Record<string, LiveQuote> = {};
        for (const q of j.quotes) map[q.symbol] = q;
        setData(map);
      } catch {
        /* keep last */
      } finally {
        setLoading(false);
        if (!cancelled) timer = setTimeout(run, intervalMs);
      }
    };
    run();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [symbols.join(","), intervalMs]);

  return { data, loading };
}

export function useChart(symbol: string, range: string, interval: string) {
  const [data, setData] = useState<ChartResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setData(null);
    const load = () => jsonGet<ChartResp>(`/api/public/chart?symbol=${encodeURIComponent(symbol)}&range=${range}&interval=${interval}`)
      .then((j) => { if (!cancelled && (j.meta || j.candles?.length)) setData(j); })
      .catch((e) => { if (!cancelled) setError((e as Error).message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    load();
    const id = setInterval(load, 3000); // live refresh every 3s
    return () => { cancelled = true; clearInterval(id); };
  }, [symbol, range, interval]);

  return { data, loading, error };
}

export type SymbolRow = { symbol: string; name: string; series?: string; isin?: string; exchange: string };

let symbolCache: SymbolRow[] | null = null;
let symbolPromise: Promise<SymbolRow[]> | null = null;

/** Loads the full NSE equity master (~2000 rows), cached in-memory. */
export function loadSymbols(): Promise<SymbolRow[]> {
  if (symbolCache) return Promise.resolve(symbolCache);
  if (symbolPromise) return symbolPromise;
  symbolPromise = jsonGet<{ rows: SymbolRow[] }>("/api/public/symbols")
    .then((j) => { symbolCache = j.rows; return j.rows; })
    .catch(() => { symbolPromise = null; return []; });
  return symbolPromise;
}

export function useSymbols() {
  const [rows, setRows] = useState<SymbolRow[]>(symbolCache ?? []);
  useEffect(() => {
    if (symbolCache) return;
    loadSymbols().then(setRows);
  }, []);
  return rows;
}
