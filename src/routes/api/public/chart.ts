import { createFileRoute } from "@tanstack/react-router";
import { yfChart } from "@/lib/yahoo.server";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=30",
};

const ALLOWED_RANGE = new Set(["1d", "5d", "1mo", "3mo", "6mo", "1y", "2y", "5y", "10y", "ytd", "max"]);
const ALLOWED_INTERVAL = new Set(["1m", "2m", "5m", "15m", "30m", "60m", "90m", "1h", "1d", "5d", "1wk", "1mo"]);

export const Route = createFileRoute("/api/public/chart")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const symbol = url.searchParams.get("symbol");
        const range = url.searchParams.get("range") ?? "1d";
        const interval = url.searchParams.get("interval") ?? "1m";
        if (!symbol) return Response.json({ error: "symbol required" }, { status: 400, headers: CORS });
        if (!ALLOWED_RANGE.has(range) || !ALLOWED_INTERVAL.has(interval)) {
          return Response.json({ error: "invalid range/interval" }, { status: 400, headers: CORS });
        }
        try {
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
