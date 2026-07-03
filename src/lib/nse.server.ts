// NSE India proxy helpers — SERVER-ONLY.
// NSE endpoints require a browser cookie + Referer. We warm up by hitting the
// public page to receive cookies, then reuse them for the JSON API call.

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36";

const BASE_HEADERS = {
  "User-Agent": UA,
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  Referer: "https://www.nseindia.com/",
  "Sec-Fetch-Site": "same-origin",
  "Sec-Fetch-Mode": "cors",
};

let cookieCache: { at: number; value: string } | null = null;

async function getCookies(): Promise<string> {
  if (cookieCache && Date.now() - cookieCache.at < 15 * 60 * 1000) return cookieCache.value;
  const warm = await fetch("https://www.nseindia.com/option-chain", {
    headers: { ...BASE_HEADERS, Accept: "text/html" },
    redirect: "follow",
  });
  const setCookieHeaders: string[] = [];
  // Cloudflare Workers headers API: iterate to gather all set-cookie values
  warm.headers.forEach((v, k) => {
    if (k.toLowerCase() === "set-cookie") setCookieHeaders.push(v);
  });
  const cookie = setCookieHeaders.map((c) => c.split(";")[0]).join("; ");
  cookieCache = { at: Date.now(), value: cookie };
  return cookie;
}

async function nseJson<T>(path: string): Promise<T> {
  const cookie = await getCookies();
  const r = await fetch(`https://www.nseindia.com${path}`, {
    headers: { ...BASE_HEADERS, Cookie: cookie },
  });
  if (!r.ok) {
    // one retry with fresh cookies
    cookieCache = null;
    const cookie2 = await getCookies();
    const r2 = await fetch(`https://www.nseindia.com${path}`, {
      headers: { ...BASE_HEADERS, Cookie: cookie2 },
    });
    if (!r2.ok) throw new Error(`NSE ${path} ${r2.status}`);
    return (await r2.json()) as T;
  }
  return (await r.json()) as T;
}

// ---------------- Option Chain ----------------

type OCLeg = { openInterest?: number; changeinOpenInterest?: number; totalTradedVolume?: number; impliedVolatility?: number; lastPrice?: number };
type OCRecord = { strikePrice: number; expiryDate: string; CE?: OCLeg; PE?: OCLeg };
type OCResponse = {
  records: { expiryDates: string[]; data: OCRecord[]; underlyingValue: number; timestamp: string };
  filtered?: { data: OCRecord[] };
};

const INDEX_SET = new Set(["NIFTY", "BANKNIFTY", "FINNIFTY", "MIDCPNIFTY", "NIFTYNXT50"]);

export type ParsedOC = {
  symbol: string;
  underlying: number;
  expiry: string;
  expiries: string[];
  rows: Array<{ strike: number; callOI: number; callChgOI: number; callIV: number; callLtp: number; putOI: number; putChgOI: number; putIV: number; putLtp: number }>;
};

export async function fetchOptionChain(symbol: string): Promise<ParsedOC> {
  const upper = symbol.toUpperCase();
  const path = INDEX_SET.has(upper)
    ? `/api/option-chain-indices?symbol=${upper}`
    : `/api/option-chain-equities?symbol=${encodeURIComponent(upper)}`;
  const j = await nseJson<OCResponse>(path);
  const expiry = j.records.expiryDates[0];
  const data = (j.filtered?.data ?? j.records.data).filter((d) => d.expiryDate === expiry);
  const strikes = [...new Set(data.map((d) => d.strikePrice))].sort((a, b) => a - b);
  // Trim to ±15 strikes around ATM
  const spot = j.records.underlyingValue;
  const idx = strikes.reduce((best, s, i) => (Math.abs(s - spot) < Math.abs(strikes[best] - spot) ? i : best), 0);
  const win = strikes.slice(Math.max(0, idx - 15), idx + 16);
  const rows = win.map((s) => {
    const rec = data.find((d) => d.strikePrice === s);
    const ce = rec?.CE ?? {};
    const pe = rec?.PE ?? {};
    return {
      strike: s,
      callOI: ce.openInterest ?? 0,
      callChgOI: ce.changeinOpenInterest ?? 0,
      callIV: ce.impliedVolatility ?? 0,
      callLtp: ce.lastPrice ?? 0,
      putOI: pe.openInterest ?? 0,
      putChgOI: pe.changeinOpenInterest ?? 0,
      putIV: pe.impliedVolatility ?? 0,
      putLtp: pe.lastPrice ?? 0,
    };
  });
  return { symbol: upper, underlying: spot, expiry, expiries: j.records.expiryDates, rows };
}

// ---------------- FII / DII ----------------

type FIIDIIRow = { date: string; category: string; buyValue: number; sellValue: number; netValue: number };

export async function fetchFIIDII(): Promise<FIIDIIRow[]> {
  const j = await nseJson<Array<{ category: string; date: string; buyValue: number; sellValue: number; netValue: number }>>(
    "/api/fiidiiTradeReact",
  );
  return j.map((r) => ({
    date: r.date,
    category: r.category,
    buyValue: r.buyValue,
    sellValue: r.sellValue,
    netValue: r.netValue,
  }));
}

// ---------------- IPO ----------------

export type IpoRaw = {
  symbol?: string;
  companyName?: string;
  series?: string;
  status?: string;                 // "Active" | "Forthcoming" | etc (present on some feeds)
  issueStartDate?: string;
  issueEndDate?: string;
  bidStartDate?: string;
  bidEndDate?: string;
  listingDate?: string;
  isBse?: string;
  isNse?: string;
  issueSize?: string;              // Rs. Cr string
  issuePrice?: string;             // band string "482 - 506"
  lotSize?: number | string;
  sr_no?: number | string;
};

export type IpoData = {
  current: IpoRaw[];
  upcoming: IpoRaw[];
  past: IpoRaw[];
  ts: number;
};

export async function fetchIPOs(): Promise<IpoData> {
  const [current, upcoming, past] = await Promise.all([
    nseJson<IpoRaw[]>("/api/ipo-current-issue").catch(() => [] as IpoRaw[]),
    nseJson<IpoRaw[]>("/api/all-upcoming-issues?category=ipo").catch(() => [] as IpoRaw[]),
    nseJson<IpoRaw[]>("/api/public-past-issues").catch(() => [] as IpoRaw[]),
  ]);
  return { current, upcoming, past, ts: Date.now() };
}

