import { createFileRoute } from "@tanstack/react-router";
import { fetchFIIDII } from "@/lib/nse.server";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=300",
};

export const Route = createFileRoute("/api/public/flows")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async () => {
        try {
          const rows = await fetchFIIDII();
          return Response.json({ rows, ts: Date.now() }, { headers: { ...CORS, "Content-Type": "application/json" } });
        } catch (e) {
          return Response.json({ rows: [], error: (e as Error).message }, { status: 502, headers: CORS });
        }
      },
    },
  },
});
