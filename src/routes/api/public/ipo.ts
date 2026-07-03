import { createFileRoute } from "@tanstack/react-router";
import { fetchIPOs } from "@/lib/nse.server";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=300",
};

export const Route = createFileRoute("/api/public/ipo")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async () => {
        try {
          const data = await fetchIPOs();
          return Response.json(data, { headers: { ...CORS, "Content-Type": "application/json" } });
        } catch (e) {
          return Response.json(
            { current: [], upcoming: [], past: [], error: (e as Error).message },
            { status: 502, headers: CORS },
          );
        }
      },
    },
  },
});
