import { createFileRoute } from "@tanstack/react-router";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "public, max-age=300",
  "Content-Type": "application/json",
};

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";

type NewsItem = {
  id: string;
  title: string;
  link: string;
  source: string;
  category: string;
  time: string;
  pubDate: number;
  impact: "bullish" | "neutral" | "bearish";
  ai: string;
};

function decodeEntities(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/<[^>]+>/g, "")
    .trim();
}

function pick(xml: string, tag: string): string {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return m ? decodeEntities(m[1]) : "";
}

function pickAll(xml: string, tag: string): string[] {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "gi");
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) out.push(m[1]);
  return out;
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}

function classify(title: string): { category: string; impact: NewsItem["impact"]; ai: string } {
  const t = title.toLowerCase();
  const bullWords = ["surge", "rally", "gain", "jump", "record high", "profit", "beat", "upgrade", "buy", "rise", "soar", "expand", "growth", "hike", "boost"];
  const bearWords = ["fall", "drop", "plunge", "loss", "miss", "downgrade", "sell", "crash", "decline", "slump", "cut", "warn", "probe", "penalty", "fraud", "raid"];
  const impact: NewsItem["impact"] = bullWords.some((w) => t.includes(w))
    ? "bullish"
    : bearWords.some((w) => t.includes(w))
    ? "bearish"
    : "neutral";

  let category = "Markets";
  if (/rbi|repo|inflation|gdp|fisc|budget|rupee|forex/.test(t)) category = "Macro";
  else if (/sebi|circular|regulation|compliance/.test(t)) category = "Regulation";
  else if (/ipo|listing|subscription/.test(t)) category = "IPO";
  else if (/bank|hdfc|icici|sbi|axis|kotak/.test(t)) category = "Banking";
  else if (/oil|crude|gold|metal|commodity/.test(t)) category = "Commodities";
  else if (/tech|infy|tcs|wipro|it services/.test(t)) category = "IT";
  else if (/auto|maruti|tata motors|mahindra|bajaj/.test(t)) category = "Auto";
  else if (/pharma|cipla|sun pharma|dr reddy/.test(t)) category = "Pharma";
  else if (/fii|dii|flows|institutional/.test(t)) category = "Flows";
  else if (/earnings|q\d|quarterly|profit|revenue/.test(t)) category = "Earnings";

  const ai =
    impact === "bullish"
      ? "Positive tone — watch for follow-through in related sector leaders."
      : impact === "bearish"
      ? "Cautious tone — monitor sector for near-term weakness and risk-off cues."
      : "Neutral development — track for confirmation before positioning.";

  return { category, impact, ai };
}

async function fetchRss(url: string, sourceFallback: string): Promise<NewsItem[]> {
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml, text/xml" } });
  if (!r.ok) return [];
  const xml = await r.text();
  const items = pickAll(xml, "item");
  return items.map((raw, i) => {
    const title = pick(raw, "title");
    const link = pick(raw, "link");
    const pub = pick(raw, "pubDate");
    const src = pick(raw, "source") || sourceFallback;
    const ts = pub ? new Date(pub).getTime() : Date.now();
    const { category, impact, ai } = classify(title);
    return {
      id: `${sourceFallback}-${i}-${ts}`,
      title,
      link,
      source: src,
      category,
      time: timeAgo(ts),
      pubDate: ts,
      impact,
      ai,
    };
  }).filter((n) => n.title);
}

export const Route = createFileRoute("/api/public/news")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const kind = url.searchParams.get("kind") ?? "market";
        try {
          let feeds: Array<Promise<NewsItem[]>> = [];
          if (kind === "sebi") {
            feeds = [
              fetchRss("https://news.google.com/rss/search?q=SEBI+India+circular+OR+notice+OR+order&hl=en-IN&gl=IN&ceid=IN:en", "SEBI News"),
            ];
          } else {
            feeds = [
              fetchRss("https://news.google.com/rss/search?q=indian+stock+market+NSE+BSE&hl=en-IN&gl=IN&ceid=IN:en", "Google News"),
              fetchRss("https://news.google.com/rss/search?q=nifty+sensex+today&hl=en-IN&gl=IN&ceid=IN:en", "Google News"),
            ];
          }
          const results = (await Promise.all(feeds)).flat();
          // dedupe by title
          const seen = new Set<string>();
          const dedup = results.filter((n) => {
            const k = n.title.toLowerCase().slice(0, 80);
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          });
          dedup.sort((a, b) => b.pubDate - a.pubDate);
          return Response.json({ items: dedup.slice(0, 60), ts: Date.now() }, { headers: CORS });
        } catch (e) {
          return Response.json({ items: [], error: (e as Error).message }, { status: 502, headers: CORS });
        }
      },
    },
  },
});
