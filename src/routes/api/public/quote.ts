import { createFileRoute } from "@tanstack/react-router";
import { yfQuotes } from "@/lib/yahoo.server";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=15",
};

export const Route = createFileRoute("/api/public/quote")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const raw = url.searchParams.get("symbols") ?? "";
        const symbols = raw.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 60);
        if (!symbols.length) {
          return Response.json({ quotes: [] }, { headers: CORS });
        }
        try {
          const quotes = await yfQuotes(symbols);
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
