// Yahoo Finance helpers — SERVER-ONLY. Do not import in the browser.
// Uses the public v8 chart endpoint (no key, no cookie) and the v1 search endpoint.
// All Indian stocks use suffix .NS (NSE) or .BO (BSE).

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";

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
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol,
  )}?range=${range}&interval=${interval}&includePrePost=false`;
  const r = await yfetch(url);
  if (!r.ok) throw new Error(`Yahoo chart ${symbol} ${r.status}`);
  const j = (await r.json()) as ChartResp;
  return j.chart.result?.[0] ?? null;
}

export async function yfQuote(symbol: string): Promise<Quote | null> {
  const res = await yfChart(symbol, "1d", "1m");
  if (!res) return null;
  const m = res.meta;
  const prev = m.chartPreviousClose ?? m.previousClose ?? m.regularMarketPrice;
  return {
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
  };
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
