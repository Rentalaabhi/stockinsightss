// Technical scanner: pulls daily candles for a universe of NSE stocks,
// runs indicator detectors, and returns ranked results.
import { createFileRoute } from "@tanstack/react-router";
import { yfChart } from "@/lib/yahoo.server";
import { runScan, type ScanRow, type Bar } from "@/lib/indicators.server";
import { NSE_DIRECTORY_UNIQUE } from "@/lib/nse-directory";
import { generateCandles, findStock } from "@/lib/market-data";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=300",
};

type CacheEntry = { at: number; rows: { rows: ScanRow[]; live: number; modeled: number } };
const CACHE = new Map<string, CacheEntry>();
const TTL_MS = 10 * 60 * 1000;

const NIFTY50 = new Set([
  "RELIANCE","TCS","HDFCBANK","INFY","ICICIBANK","BHARTIARTL","ITC","SBIN","LT","HINDUNILVR",
  "AXISBANK","KOTAKBANK","MARUTI","BAJFINANCE","SUNPHARMA","ASIANPAINT","TITAN","ULTRACEMCO",
  "NESTLEIND","WIPRO","M&M","NTPC","POWERGRID","TATAMOTORS","HCLTECH","ADANIENT","ADANIPORTS",
  "ONGC","JSWSTEEL","COALINDIA","TATASTEEL","BAJAJFINSV","INDUSINDBK","HDFCLIFE","SBILIFE",
  "GRASIM","BRITANNIA","DIVISLAB","CIPLA","DRREDDY","HEROMOTOCO","EICHERMOT","BAJAJ-AUTO",
  "APOLLOHOSP","TATACONSUM","BPCL","UPL","LTIM","HINDALCO","TECHM",
]);

function getUniverse(kind: string): { symbol: string; name: string }[] {
  if (kind === "nifty50") {
    return NSE_DIRECTORY_UNIQUE.filter((e) => NIFTY50.has(e.symbol)).map((e) => ({ symbol: e.symbol, name: e.name }));
  }
  // "all" (~220 stocks in our directory — full NSE would need the master feed)
  return NSE_DIRECTORY_UNIQUE.map((e) => ({ symbol: e.symbol, name: e.name }));
}

async function fetchLiveBars(symbol: string): Promise<Bar[] | null> {
  try {
    const res = await yfChart(`${symbol}.NS`, "6mo", "1d");
    if (!res?.timestamp || !res.indicators.quote[0]) return null;
    const q = res.indicators.quote[0];
    const bars: Bar[] = [];
    for (let i = 0; i < res.timestamp.length; i++) {
      const c = q.close[i], o = q.open[i], h = q.high[i], l = q.low[i], v = q.volume[i];
      if (c == null || o == null || h == null || l == null || v == null) continue;
      bars.push({ t: res.timestamp[i], o, h, l, c, v });
    }
    return bars.length >= 40 ? bars : null;
  } catch { return null; }
}

// Yahoo aggressively rate-limits datacenter IPs (429). When live bars are
// unavailable, fall back to the deterministic market model so the scanner
// always returns ranked results instead of an empty table.
function modelBars(symbol: string): Bar[] {
  const base = findStock(symbol)?.price ?? 1000;
  return generateCandles(symbol, 130, base).map((c) => ({ ...c }));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function scan(universe: string): Promise<{ rows: ScanRow[]; live: number; modeled: number }> {
  const cached = CACHE.get(universe);
  if (cached && Date.now() - cached.at < TTL_MS) return cached.rows;

  const stocks = getUniverse(universe);
  const rows: ScanRow[] = [];
  let live = 0, modeled = 0;
  const CAP = 4;
  for (let i = 0; i < stocks.length; i += CAP) {
    const batch = stocks.slice(i, i + CAP);
    const results = await Promise.allSettled(
      batch.map(async (s) => {
        let bars = await fetchLiveBars(s.symbol);
        if (bars) live++;
        else { bars = modelBars(s.symbol); modeled++; }
        return runScan(s.symbol, s.name, bars);
      }),
    );
    for (const r of results) if (r.status === "fulfilled" && r.value) rows.push(r.value);
    if (i + CAP < stocks.length) await sleep(250);
  }
  rows.sort((a, b) => b.score - a.score);
  const out = { rows, live, modeled };
  CACHE.set(universe, { at: Date.now(), rows: out });
  return out;
}

export const Route = createFileRoute("/api/public/scanner")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const universe = url.searchParams.get("universe") ?? "nifty50";
        try {
          const { rows, live, modeled } = await scan(universe);
          return Response.json(
            { rows, universe, count: rows.length, live, modeled, ts: Date.now() },
            { headers: { ...CORS, "Content-Type": "application/json" } },
          );
        } catch (e) {
          return Response.json(
            { rows: [], universe, error: (e as Error).message, ts: Date.now() },
            { status: 200, headers: CORS },
          );
        }
      },
    },
  },
});
