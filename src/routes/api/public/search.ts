import { createFileRoute } from "@tanstack/react-router";
import { yfSearch } from "@/lib/yahoo.server";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=300",
};

export const Route = createFileRoute("/api/public/search")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const q = (url.searchParams.get("q") ?? "").trim();
        if (q.length < 1) return Response.json({ hits: [] }, { headers: CORS });
        try {
          const hits = await yfSearch(q);
          return Response.json({ hits }, { headers: { ...CORS, "Content-Type": "application/json" } });
        } catch (e) {
          return Response.json({ hits: [], error: (e as Error).message }, { status: 502, headers: CORS });
        }
      },
    },
  },
});
