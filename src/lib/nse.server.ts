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
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      if (attempt > 0) cookieCache = null;
      const cookie = await getCookies();
      const r = await fetch(`https://www.nseindia.com${path}`, {
        headers: { ...BASE_HEADERS, Cookie: cookie },
      });
      if (r.ok) return (await r.json()) as T;
      lastErr = new Error(`NSE ${path} ${r.status}`);
    } catch (e) {
      lastErr = e;
    }
    await new Promise((res) => setTimeout(res, 400 * (attempt + 1)));
  }
  throw lastErr instanceof Error ? lastErr : new Error(`NSE ${path} failed`);
}

// ---------------- Option Chain ----------------

type OCLeg = { openInterest?: number; changeinOpenInterest?: number; totalTradedVolume?: number; impliedVolatility?: number; lastPrice?: number };
type OCRecord = { strikePrice: number; expiryDate?: string; expiryDates?: string; CE?: OCLeg & { underlyingValue?: number; expiryDate?: string }; PE?: OCLeg & { underlyingValue?: number; expiryDate?: string } };
type OCResponse = {
  records?: { expiryDates?: string[]; strikePrices?: number[]; data?: OCRecord[]; underlyingValue?: number; timestamp?: string };
  filtered?: { data: OCRecord[] };
};
type OCContractInfo = { expiryDates?: string[]; strikePrice?: string[] };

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
  const isIdx = INDEX_SET.has(upper);
  const contract = await nseJson<OCContractInfo>(`/api/option-chain-contract-info?symbol=${encodeURIComponent(upper)}`);
  const expiries = contract.expiryDates ?? [];
  const expiry = expiries[0];
  if (!expiry) throw new Error(`NSE option-chain expiry unavailable for ${upper}`);
  const expiryParam = `&expiry=${encodeURIComponent(expiry)}`;
  const paths = isIdx
    ? [
        `/api/option-chain-v3?type=Indices&symbol=${encodeURIComponent(upper)}${expiryParam}`,
        `/api/option-chain-indices?symbol=${encodeURIComponent(upper)}${expiryParam}`,
      ]
    : [
        `/api/option-chain-v3?type=Equity&symbol=${encodeURIComponent(upper)}${expiryParam}`,
        `/api/option-chain-equities?symbol=${encodeURIComponent(upper)}${expiryParam}`,
      ];
  let j: OCResponse | null = null;
  let lastErr: unknown = null;
  for (const p of paths) {
    try { j = await nseJson<OCResponse>(p); break; } catch (e) { lastErr = e; }
  }
  if (!j?.records?.data?.length) throw lastErr instanceof Error ? lastErr : new Error("NSE option-chain returned no rows");
  const allData = j.filtered?.data?.length ? j.filtered.data : j.records.data;
  const data = allData.filter((d) => (d.expiryDates ?? d.expiryDate ?? d.CE?.expiryDate ?? d.PE?.expiryDate) === expiry);
  const chainRows = data.length ? data : allData;
  const strikes = [...new Set(chainRows.map((d) => d.strikePrice))].sort((a, b) => a - b);
  // Trim to ±15 strikes around ATM
  const spot = j.records.underlyingValue ?? chainRows.find((d) => d.CE?.underlyingValue || d.PE?.underlyingValue)?.CE?.underlyingValue ?? chainRows.find((d) => d.PE?.underlyingValue)?.PE?.underlyingValue ?? 0;
  const idx = strikes.reduce((best, s, i) => (Math.abs(s - spot) < Math.abs(strikes[best] - spot) ? i : best), 0);
  const win = strikes.slice(Math.max(0, idx - 15), idx + 16);
  const rows = win.map((s) => {
    const rec = chainRows.find((d) => d.strikePrice === s);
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
  return { symbol: upper, underlying: spot, expiry, expiries: j.records.expiryDates ?? expiries, rows };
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
  status?: string;
  issueStartDate?: string;
  issueEndDate?: string;
  bidStartDate?: string;
  bidEndDate?: string;
  listingDate?: string;
  isBse?: string;
  isNse?: string;
  issueSize?: string;
  issuePrice?: string;         // band, e.g. "Rs.161 to Rs.170"
  lotSize?: number | string;
  sr_no?: number | string;
  // enrichment fields carried through from other feeds
  sharesOffered?: string;      // shares offered (from current-issue: noOfSharesOffered)
  sharesBid?: string;          // shares bid so far
  subscribedTimes?: string;    // noOfTime — "6.57" means 6.57x subscribed
  category?: "MAINBOARD" | "SME";
};

export type IpoData = {
  current: IpoRaw[];
  upcoming: IpoRaw[];
  past: IpoRaw[];
  ts: number;
};

// Raw field names differ across NSE feeds — normalize to a single shape.
type AnyRow = Record<string, unknown>;
function pick(r: AnyRow, ...keys: string[]): string | undefined {
  for (const k of keys) {
    const v = r[k];
    if (v !== undefined && v !== null && String(v).trim() !== "" && String(v).trim() !== "-") return String(v).trim();
  }
  return undefined;
}
function normalize(r: AnyRow): IpoRaw {
  const symbol = pick(r, "symbol", "htmSym")?.toUpperCase();
  const isSme = (pick(r, "series", "securityType") ?? "").toUpperCase() === "SME";
  return {
    symbol,
    companyName: pick(r, "companyName", "company"),
    series: pick(r, "series", "securityType"),
    status: pick(r, "status"),
    issueStartDate: pick(r, "issueStartDate", "bidStartDate", "ipoStartDate"),
    issueEndDate: pick(r, "issueEndDate", "bidEndDate", "ipoEndDate"),
    listingDate: pick(r, "listingDate"),
    isBse: pick(r, "isBse"),
    isNse: pick(r, "isNse"),
    issueSize: pick(r, "issueSize"),
    issuePrice: pick(r, "issuePrice", "priceRange"),
    lotSize: pick(r, "lotSize", "marketLot"),
    sharesOffered: pick(r, "noOfSharesOffered", "sharesOffered"),
    sharesBid: pick(r, "noOfsharesBid", "noOfSharesBid", "sharesBid"),
    subscribedTimes: pick(r, "noOfTime", "timesSubscribed"),
    category: isSme ? "SME" : "MAINBOARD",
  };
}

function merge(primary: IpoRaw, extra?: IpoRaw): IpoRaw {
  if (!extra) return primary;
  const out: IpoRaw = { ...primary };
  for (const k of Object.keys(extra) as (keyof IpoRaw)[]) {
    if (out[k] === undefined || out[k] === null || out[k] === "" || out[k] === "-") {
      // @ts-expect-error index assignment across union
      out[k] = extra[k];
    }
  }
  return out;
}

export async function fetchIPOs(): Promise<IpoData> {
  const [currentRaw, upcomingRaw, pastRaw] = await Promise.all([
    nseJson<AnyRow[]>("/api/ipo-current-issue").catch(() => [] as AnyRow[]),
    nseJson<AnyRow[]>("/api/all-upcoming-issues?category=ipo").catch(() => [] as AnyRow[]),
    nseJson<AnyRow[]>("/api/public-past-issues").catch(() => [] as AnyRow[]),
  ]);

  const current = (currentRaw ?? []).map(normalize);
  const upcoming = (upcomingRaw ?? []).map(normalize);
  const past = (pastRaw ?? []).map(normalize);

  // Build a symbol -> record lookup across all feeds so a "current" issue with
  // only subscription data can pick up its price band / lot / issue size from
  // whichever feed originally published them.
  const detailIndex = new Map<string, IpoRaw>();
  for (const list of [upcoming, past, current]) {
    for (const r of list) {
      if (!r.symbol) continue;
      const existing = detailIndex.get(r.symbol);
      detailIndex.set(r.symbol, merge(existing ?? r, r));
    }
  }

  const enrich = (r: IpoRaw): IpoRaw => (r.symbol ? merge(r, detailIndex.get(r.symbol)) : r);

  return {
    current: current.map(enrich),
    upcoming: upcoming.map(enrich),
    past: past.map(enrich),
    ts: Date.now(),
  };
}


