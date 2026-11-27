import { createFileRoute } from "@tanstack/react-router";
import { yfQuotes } from "@/lib/yahoo.server";
import { fetchNseQuotes, type NseQuote } from "@/lib/nse-mcp.server";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=2",
};

export const Route = createFileRoute("/api/public/quote")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const raw = url.searchParams.get("symbols") ?? "";
        const symbols = raw
          .split(",")
          .map((s) => s.trim())
          .filter((s) => /^[A-Za-z0-9^&_.-]{1,24}$/.test(s))
          .slice(0, 60);
        if (!symbols.length) {
          return Response.json({ quotes: [] }, { headers: CORS });
        }
        try {
          let nseQuotes: NseQuote[] = [];
          try {
            nseQuotes = await fetchNseQuotes(symbols);
          } catch {
            // Keep the existing Yahoo source available if NSE is temporarily unreachable.
          }
          const nseSymbols = new Set(nseQuotes.map((quote) => quote.symbol.toUpperCase()));
          const yahooQuotes = await yfQuotes(symbols.filter((symbol) => !nseSymbols.has(symbol.toUpperCase())));
          const quotesBySymbol = new Map(
            [...nseQuotes, ...yahooQuotes].map((quote) => [quote.symbol.toUpperCase(), quote]),
          );
          const quotes = symbols
            .map((symbol) => quotesBySymbol.get(symbol.toUpperCase()))
            .filter((quote) => quote !== undefined);
          return Response.json(
            { quotes, ts: Date.now() },
            { headers: { ...CORS, "Content-Type": "application/json" } },
          );
        } catch (e) {
          return Response.json(
            { quotes: [], error: (e as Error).message },
            { status: 502, headers: CORS },
          );
        }
      },
    },
  },
});
