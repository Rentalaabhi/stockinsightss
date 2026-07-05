import { createFileRoute } from "@tanstack/react-router";
import { yfSearch } from "@/lib/yahoo.server";
import { NSE_DIRECTORY_UNIQUE } from "@/lib/nse-directory";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=300",
};

const SYMBOL_ALIASES: Record<string, { symbol: string; name: string; sector: string }> = {
  ALOK: { symbol: "ALOKINDS", name: "Alok Industries Limited", sector: "Textiles" },
  ALOKINDS: { symbol: "ALOKINDS", name: "Alok Industries Limited", sector: "Textiles" },
};

export const Route = createFileRoute("/api/public/search")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const q = (url.searchParams.get("q") ?? "").trim();
        if (q.length < 1) return Response.json({ hits: [] }, { headers: CORS });
        const localHits = NSE_DIRECTORY_UNIQUE
          .filter((s) => s.symbol.toLowerCase().includes(q.toLowerCase()) || s.name.toLowerCase().includes(q.toLowerCase()))
          .slice(0, 8)
          .map((s) => ({ symbol: `${s.symbol}.NS`, name: s.name, exchange: "NSI", type: "EQUITY" }));
        const alias = SYMBOL_ALIASES[q.toUpperCase().replace(/\.(NS|BO)$/, "")];
        const aliasHits = alias ? [{ symbol: `${alias.symbol}.NS`, name: alias.name, exchange: "NSI", type: "EQUITY" }] : [];
        const directHit = /^[A-Za-z0-9&-]{2,20}$/.test(q)
          ? [{ symbol: `${q.toUpperCase().replace(/\.(NS|BO)$/, "")}.NS`, name: `${q.toUpperCase().replace(/\.(NS|BO)$/, "")} NSE/BSE equity`, exchange: "NSI", type: "EQUITY" }]
          : [];
        try {
          const liveHits = await yfSearch(q);
          const seen = new Set<string>();
          const hits = [...liveHits, ...aliasHits, ...localHits, ...directHit].filter((h) => {
            const key = `${h.symbol}-${h.exchange}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          return Response.json({ hits }, { headers: { ...CORS, "Content-Type": "application/json" } });
        } catch (e) {
          return Response.json({ hits: [...aliasHits, ...localHits, ...directHit], error: (e as Error).message }, { status: 200, headers: CORS });
        }
      },
    },
  },
});
