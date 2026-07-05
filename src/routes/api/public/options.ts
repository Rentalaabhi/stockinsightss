import { createFileRoute } from "@tanstack/react-router";
import { fetchOptionChain } from "@/lib/nse.server";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=30",
};

export const Route = createFileRoute("/api/public/options")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const symbol = (url.searchParams.get("symbol") ?? "NIFTY").toUpperCase();
        try {
          const oc = await fetchOptionChain(symbol);
          return Response.json({ ...oc, ts: Date.now() }, { headers: { ...CORS, "Content-Type": "application/json" } });
        } catch (e) {
          return Response.json(
            { symbol, underlying: 0, expiry: "", expiries: [], rows: [], ts: Date.now(), error: (e as Error).message, fallback: true },
            { status: 200, headers: { ...CORS, "Content-Type": "application/json" } },
          );
        }
      },
    },
  },
});
