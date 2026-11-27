// Yahoo Finance helpers — SERVER-ONLY. Do not import in the browser.
// Uses the public v8 chart endpoint (no key, no cookie) and the v1 search endpoint.
// All Indian stocks use suffix .NS (NSE) or .BO (BSE).

const UA =
  "Mozilla/5.0";

type ChartResp = {
  chart: {
    result: Array<{
      meta: {
        symbol: string;
        regularMarketPrice: number;
        chartPreviousClose?: number;
        previousClose?: number;
        regularMarketDayHigh?: number;
        regularMarketDayLow?: number;
        regularMarketVolume?: number;
        regularMarketTime?: number;
        fiftyTwoWeekHigh?: number;
        fiftyTwoWeekLow?: number;
        currency?: string;
        exchangeName?: string;
        longName?: string;
        shortName?: string;
      };
      timestamp?: number[];
      indicators: {
        quote: Array<{
          open: (number | null)[];
          high: (number | null)[];
          low: (number | null)[];
          close: (number | null)[];
          volume: (number | null)[];
        }>;
      };
    }> | null;
    error: { code: string; description: string } | null;
  };
};

export type Quote = {
  symbol: string;
  name?: string;
  price: number;
  change: number;
  changePct: number;
  prevClose: number;
  high?: number;
  low?: number;
  volume?: number;
  currency?: string;
  source?: "NSE" | "Yahoo Finance";
  asOf?: string;
};

async function yfetch(url: string): Promise<Response> {
  const r = await fetch(url, {
    headers: {
      "User-Agent": UA,
      Accept: "application/json,text/plain,*/*",
      "Accept-Language": "en-US,en;q=0.9",
    },
  });
  return r;
}

export async function yfChart(
  symbol: string,
  range: string = "1d",
  interval: string = "1m",
): Promise<ChartResp["chart"]["result"] extends (infer T)[] | null ? T | null : never> {
  const real = resolveAlias(symbol);
  const key = `${real}|${range}|${interval}`;
  const hit = chartCache.get(key);
  if (hit && Date.now() - hit.at < 2000) return hit.val;
  let lastStatus = 0;
  for (const host of ["query1", "query2"]) {
    const url = `https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      real,
    )}?range=${range}&interval=${interval}&includePrePost=false`;
    const r = await yfetch(url);
    if (!r.ok) { lastStatus = r.status; if (r.status === 404) break; continue; }
    const j = (await r.json()) as ChartResp;
    const val = j.chart.result?.[0] ?? null;
    if (val) val.meta.symbol = symbol; // keep caller's key
    chartCache.set(key, { at: Date.now(), val });
    if (chartCache.size > 500) chartCache.clear();
    return val;
  }
  if (hit) return hit.val; // stale fallback on rate-limit
  throw new Error(`Yahoo chart ${symbol} ${lastStatus}`);
}

// Short-lived cache so 5s polling from many users doesn't hammer Yahoo.
const chartCache = new Map<string, { at: number; val: any }>();

// Renamed / demerged / index tickers → current Yahoo symbols.
const ALIASES: Record<string, string> = {
  TATAMOTORS: "TMPV", ZOMATO: "ETERNAL",
  NIFTY: "^NSEI", NIFTY50: "^NSEI", BANKNIFTY: "^NSEBANK", SENSEX: "^BSESN",
  FINNIFTY: "NIFTY_FIN_SERVICE", MIDCPNIFTY: "NIFTY_MID_SELECT", INDIAVIX: "^INDIAVIX",
};
export function resolveAlias(sym: string): string {
  const m = sym.toUpperCase().match(/^(.+?)(\.(NS|BO))?$/);
  if (!m) return sym;
  const a = ALIASES[m[1]];
  if (!a) return sym;
  if (a.startsWith("^") || a.startsWith("NIFTY_")) return a.startsWith("^") ? a : `${a}.NS`;
  return `${a}${m[2] ?? ".NS"}`;
}

export async function yfQuote(symbol: string): Promise<Quote | null> {
  const res = await yfChart(symbol, "1d", "1m");
  if (!res) return null;
  const m = res.meta;
  const prev = m.chartPreviousClose ?? m.previousClose ?? m.regularMarketPrice;
  const quote: Quote = {
    symbol: m.symbol,
    name: m.longName ?? m.shortName,
    price: m.regularMarketPrice,
    prevClose: prev,
    change: m.regularMarketPrice - prev,
    changePct: prev ? ((m.regularMarketPrice - prev) / prev) * 100 : 0,
    high: m.regularMarketDayHigh,
    low: m.regularMarketDayLow,
    volume: m.regularMarketVolume,
    currency: m.currency,
    source: "Yahoo Finance",
  };
  if (m.regularMarketTime) quote.asOf = new Date(m.regularMarketTime * 1000).toISOString();
  return quote;
}

export async function yfQuotes(symbols: string[]): Promise<Quote[]> {
  // Parallelize with a concurrency cap.
  const CAP = 12;
  const out: Quote[] = [];
  for (let i = 0; i < symbols.length; i += CAP) {
    const batch = symbols.slice(i, i + CAP);
    const results = await Promise.allSettled(batch.map((s) => yfQuote(s)));
    for (const r of results) {
      if (r.status === "fulfilled" && r.value) out.push(r.value);
    }
  }
  return out;
}

export type SearchHit = { symbol: string; name: string; exchange: string; type: string };

export async function yfSearch(q: string): Promise<SearchHit[]> {
  const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
    q,
  )}&quotesCount=15&newsCount=0&lang=en-IN&region=IN`;
  const r = await yfetch(url);
  if (!r.ok) return [];
  const j = (await r.json()) as {
    quotes?: Array<{ symbol: string; shortname?: string; longname?: string; exchange?: string; quoteType?: string }>;
  };
  return (j.quotes ?? [])
    .filter((x) => x.symbol && (x.exchange === "NSI" || x.exchange === "BSE" || x.symbol.endsWith(".NS") || x.symbol.endsWith(".BO")))
    .map((x) => ({
      symbol: x.symbol,
      name: x.longname || x.shortname || x.symbol,
      exchange: x.exchange || "",
      type: x.quoteType || "EQUITY",
    }));
}
