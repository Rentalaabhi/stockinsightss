import { createFileRoute } from "@tanstack/react-router";
import { yfChart } from "@/lib/yahoo.server";
import { fetchNseDailyHistory, fetchNseQuote, isNseEquitySymbol } from "@/lib/nse-mcp.server";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=4",
};

const ALLOWED_RANGE = new Set(["1d", "5d", "1mo", "3mo", "6mo", "1y", "2y", "5y", "10y", "ytd", "max"]);
const ALLOWED_INTERVAL = new Set(["1m", "2m", "5m", "15m", "30m", "60m", "90m", "1h", "1d", "5d", "1wk", "1mo"]);
const NSE_HISTORY_MONTHS: Record<string, number> = { "3mo": 3, "6mo": 6, "1y": 12, "5y": 60 };

export const Route = createFileRoute("/api/public/chart")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const symbol = url.searchParams.get("symbol")?.trim() ?? "";
        const range = url.searchParams.get("range") ?? "1d";
        const interval = url.searchParams.get("interval") ?? "1m";
        if (!/^[A-Za-z0-9^&_.-]{1,24}$/.test(symbol)) {
          return Response.json({ error: "valid symbol required" }, { status: 400, headers: CORS });
        }
        if (!ALLOWED_RANGE.has(range) || !ALLOWED_INTERVAL.has(interval)) {
          return Response.json({ error: "invalid range/interval" }, { status: 400, headers: CORS });
        }
        try {
          const nseMonths = NSE_HISTORY_MONTHS[range];
          if ((interval === "1d" || interval === "1wk") && nseMonths && isNseEquitySymbol(symbol)) {
            try {
              const [history, quote] = await Promise.all([
                fetchNseDailyHistory(symbol, nseMonths),
                fetchNseQuote(symbol),
              ]);
              const candles = history.map((row) => ({
                t: Date.parse(`${row.date}T00:00:00+05:30`),
                o: row.open,
                h: row.high,
                l: row.low,
                c: row.close,
                v: row.volume,
              })).filter((candle) => Number.isFinite(candle.t));
              const last = candles[candles.length - 1];
              if (last && candles.length) {
                return Response.json(
                  {
                    meta: {
                      symbol,
                      prevClose: quote?.prevClose,
                      price: quote?.price ?? last.c,
                      currency: "INR",
                      exchange: "NSE",
                    },
                    candles,
                    ts: Date.now(),
                    source: "NSE Bhavcopy",
                    asOf: quote?.asOf,
                  },
                  { headers: { ...CORS, "Content-Type": "application/json" } },
                );
              }
            } catch {
              // Fall through to Yahoo's chart feed if historical NSE data is unavailable.
            }
          }
          const res = await yfChart(symbol, range, interval);
          if (!res) return Response.json({ candles: [], meta: null }, { headers: CORS });
          const q = res.indicators.quote[0];
          const ts = res.timestamp ?? [];
          const candles = ts
            .map((t, i) => ({
              t: t * 1000,
              o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i], v: q.volume[i],
            }))
            .filter((k) => k.c != null && k.o != null);
          return Response.json(
            {
              meta: {
                symbol: res.meta.symbol,
                name: res.meta.longName ?? res.meta.shortName,
                prevClose: res.meta.chartPreviousClose ?? res.meta.previousClose,
                price: res.meta.regularMarketPrice,
                currency: res.meta.currency,
                exchange: res.meta.exchangeName,
                high52: res.meta.fiftyTwoWeekHigh,
                low52: res.meta.fiftyTwoWeekLow,
              },
              candles,
              ts: Date.now(),
            },
            { headers: { ...CORS, "Content-Type": "application/json" } },
          );
        } catch (e) {
          return Response.json(
            { candles: [], meta: null, ts: Date.now(), error: (e as Error).message, fallback: true },
            { headers: CORS },
          );
        }
      },
    },
  },
});
