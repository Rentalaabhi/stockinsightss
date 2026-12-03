import { createFileRoute } from "@tanstack/react-router";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=900",
};

export const Route = createFileRoute("/api/public/constituents")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const indexKey = new URL(request.url).searchParams.get("index")?.trim().toUpperCase() ?? "";
        const { fetchOfficialConstituents, isSupportedConstituentIndex } =
          await import("@/lib/index-constituents.server");
        if (!isSupportedConstituentIndex(indexKey)) {
          return Response.json(
            { error: "Choose a supported market index." },
            { status: 400, headers: { ...CORS, "Cache-Control": "no-store" } },
          );
        }

        try {
          const result = await fetchOfficialConstituents(indexKey);
          return Response.json(result, { headers: { ...CORS, "Content-Type": "application/json" } });
        } catch (error) {
          console.warn("Official index constituent source unavailable", indexKey, error);
          return Response.json(
            { error: "Official constituent data is temporarily unavailable. Please try again." },
            { status: 503, headers: { ...CORS, "Cache-Control": "no-store" } },
          );
        }
      },
    },
  },
});