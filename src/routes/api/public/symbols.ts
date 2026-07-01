// Full NSE equity master (~2000+ symbols). Pulled from the public NSE archives CSV.
// Cached at the edge for 24h.
import { createFileRoute } from "@tanstack/react-router";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=86400",
};

const NSE_CSV = "https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv";
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/122.0 Safari/537.36";

type Row = { symbol: string; name: string; series: string; isin: string; exchange: "NSE" };

let cache: { at: number; rows: Row[] } | null = null;

async function fetchNSE(): Promise<Row[]> {
  if (cache && Date.now() - cache.at < 6 * 60 * 60 * 1000) return cache.rows;
  const r = await fetch(NSE_CSV, { headers: { "User-Agent": UA, Accept: "text/csv" } });
  if (!r.ok) throw new Error("NSE csv " + r.status);
  const text = await r.text();
  const lines = text.split(/\r?\n/).slice(1); // strip header
  const rows: Row[] = [];
  for (const ln of lines) {
    if (!ln) continue;
    const cols = ln.split(",").map((c) => c.trim());
    // SYMBOL, NAME OF COMPANY, SERIES, DATE OF LISTING, PAID UP VALUE, MARKET LOT, ISIN NUMBER, FACE VALUE
    if (cols.length < 7) continue;
    if (cols[2] !== "EQ" && cols[2] !== "BE") continue;
    rows.push({ symbol: cols[0], name: cols[1], series: cols[2], isin: cols[6], exchange: "NSE" });
  }
  cache = { at: Date.now(), rows };
  return rows;
}

export const Route = createFileRoute("/api/public/symbols")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async () => {
        try {
          const rows = await fetchNSE();
          return Response.json(
            { rows, count: rows.length, ts: Date.now() },
            { headers: { ...CORS, "Content-Type": "application/json" } },
          );
        } catch (e) {
          return Response.json({ rows: [], error: (e as Error).message }, { status: 502, headers: CORS });
        }
      },
    },
  },
});
