const NSE_INDEX_BASE_URL = "https://nsearchives.nseindia.com/content/indices/";
const NSE_EQUITY_MASTER_URL = "https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv";
const BSE_SENSEX_URL = "https://www.bseindia.com/sensex/IndicesWatch_Weight?iname=BSE30%20%20&index_Code=16";
const REQUEST_TIMEOUT_MS = 15_000;
const CONSTITUENT_CACHE_MS = 15 * 60 * 1000;
const NSE_MASTER_CACHE_MS = 12 * 60 * 60 * 1000;
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/122.0 Safari/537.36";

type IndexDefinition = {
  indexName: string;
  filename?: string;
  industryFilter?: string[];
  sourceNote?: string;
};

export type OfficialConstituent = {
  symbol: string;
  name: string;
  exchange: "NSE" | "BSE";
  industry?: string;
  isin?: string;
  securityCode?: string;
};

export type OfficialConstituentList = {
  key: string;
  indexName: string;
  provider: "NSE Indices" | "BSE";
  sourceUrl: string;
  sourceNote: string;
  sourceAsOf: string | null;
  fetchedAt: string;
  constituents: OfficialConstituent[];
  hasConstituents: boolean;
};

const NSE_INDEXES: Record<string, IndexDefinition> = {
  NIFTY50: { indexName: "NIFTY 50", filename: "ind_nifty50list.csv" },
  BANKNIFTY: { indexName: "NIFTY BANK", filename: "ind_niftybanklist.csv" },
  FINNIFTY: { indexName: "NIFTY FINANCIAL SERVICES", filename: "ind_niftyfinancelist.csv" },
  MIDCPNIFTY: { indexName: "NIFTY MIDCAP SELECT", filename: "ind_niftymidcapselect_list.csv" },
  NIFTY_IT: { indexName: "NIFTY IT", filename: "ind_niftyitlist.csv" },
  NIFTY_AUTO: { indexName: "NIFTY AUTO", filename: "ind_niftyautolist.csv" },
  NIFTY_PHARMA: { indexName: "NIFTY PHARMA", filename: "ind_niftypharmalist.csv" },
  NIFTY_FMCG: { indexName: "NIFTY FMCG", filename: "ind_niftyfmcglist.csv" },
  NIFTY_ENERGY: { indexName: "NIFTY ENERGY", filename: "ind_niftyenergylist.csv" },
  NIFTY_METAL: { indexName: "NIFTY METAL", filename: "ind_niftymetallist.csv" },
  NIFTY_REALTY: { indexName: "NIFTY REALTY", filename: "ind_niftyrealtylist.csv" },
  NIFTY_PSU_BANK: { indexName: "NIFTY PSU BANK", filename: "ind_niftypsubanklist.csv" },
  NIFTY500_TELECOM: {
    indexName: "NIFTY 500 · Telecommunication",
    filename: "ind_nifty500list.csv",
    industryFilter: ["Telecommunication"],
    sourceNote: "NIFTY 500 constituents filtered by the official NSE Telecommunication industry label.",
  },
  NIFTY500_CAPITAL_GOODS: {
    indexName: "NIFTY 500 · Capital Goods",
    filename: "ind_nifty500list.csv",
    industryFilter: ["Capital Goods"],
    sourceNote: "NIFTY 500 constituents filtered by the official NSE Capital Goods industry label.",
  },
  NIFTY500_CONSUMER: {
    indexName: "NIFTY 500 · Consumer Discretionary",
    filename: "ind_nifty500list.csv",
    industryFilter: ["Consumer Durables", "Consumer Services", "Textiles"],
    sourceNote: "NIFTY 500 constituents filtered by NSE Consumer Durables, Consumer Services, and Textiles industry labels.",
  },
};

const NON_STOCK_INDEXES: Record<string, string> = {
  INDIAVIX: "India VIX is a volatility index and has no stock constituents.",
};

const constituentCache = new Map<string, { at: number; value: OfficialConstituentList }>();
let nseMasterCache: { at: number; byIsin: Map<string, { symbol: string; name: string }> } | null = null;

function parseCsvRow(line: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index] ?? "";
    if (character === '"') {
      if (inQuotes && line[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (character === "," && !inQuotes) {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += character;
    }
  }
  cells.push(cell.trim());
  return cells;
}

function parseNseIndexCsv(text: string, key: string, definition: IndexDefinition): OfficialConstituent[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim().length > 0);
  const header = lines[0]?.split(",").map((cell) => cell.trim().toLowerCase()) ?? [];
  const nameIndex = header.indexOf("company name");
  const industryIndex = header.indexOf("industry");
  const symbolIndex = header.indexOf("symbol");
  const seriesIndex = header.indexOf("series");
  const isinIndex = header.indexOf("isin code");
  if (nameIndex < 0 || symbolIndex < 0 || industryIndex < 0) {
    throw new Error("NSE index file did not have the expected columns");
  }

  const allowedIndustries = definition.industryFilter
    ? new Set(definition.industryFilter.map((industry) => industry.toLowerCase()))
    : null;
  const constituents: OfficialConstituent[] = [];
  for (const line of lines.slice(1)) {
    const cells = parseCsvRow(line);
    const symbol = cells[symbolIndex]?.trim().toUpperCase() ?? "";
    const name = cells[nameIndex]?.trim() ?? "";
    const industry = cells[industryIndex]?.trim() ?? "";
    const series = seriesIndex >= 0 ? cells[seriesIndex]?.trim().toUpperCase() : undefined;
    if (!/^[A-Z0-9&_.-]{1,24}$/.test(symbol) || !name) continue;
    if (series && series !== "EQ" && series !== "BE") continue;
    if (allowedIndustries && !allowedIndustries.has(industry.toLowerCase())) continue;

    const constituent: OfficialConstituent = { symbol, name, industry, exchange: "NSE" };
    const isin = isinIndex >= 0 ? cells[isinIndex]?.trim() : undefined;
    if (isin) constituent.isin = isin;
    constituents.push(constituent);
  }
  return constituents;
}

function htmlCellText(value: string): string {
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function extractBseSensexRows(html: string): { rows: Array<{ code: string; name: string; isin: string }>; asOf: string | null } {
  const tables = html.match(/<table\b[^>]*>[\s\S]*?<\/table>/gi) ?? [];
  for (const table of tables) {
    const tableRows = table.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) ?? [];
    let headerFound = false;
    const constituents: Array<{ code: string; name: string; isin: string }> = [];
    for (const row of tableRows) {
      const cells = (row.match(/<t[dh]\b[^>]*>[\s\S]*?<\/t[dh]>/gi) ?? []).map(htmlCellText);
      const normalized = cells.map((cell) => cell.toLowerCase());
      if (normalized.includes("security code") && normalized.includes("company") && normalized.some((cell) => cell.startsWith("isin"))) {
        headerFound = true;
        continue;
      }
      if (!headerFound || cells.length < 3) continue;
      const code = cells[0]?.replace(/\D/g, "") ?? "";
      const isin = cells[2]?.match(/\b[A-Z]{2}[A-Z0-9]{9}\d\b/i)?.[0]?.toUpperCase() ?? "";
      const name = cells[1] ?? "";
      if (code && isin && name) constituents.push({ code, name, isin });
    }
    if (headerFound && constituents.length > 0) {
      const pageText = htmlCellText(html);
      const asOf = pageText.match(/\bAs on\s+([0-9]{1,2}\s+[A-Za-z]{3}\s+[0-9]{2,4})/i)?.[1] ?? null;
      return { rows: constituents, asOf };
    }
  }
  throw new Error("BSE Sensex page did not include its constituent table");
}

async function fetchText(url: string, headers: Record<string, string>): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { headers, signal: controller.signal });
    if (!response.ok) throw new Error(`Official market source returned ${response.status}`);
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

async function getNseMasterByIsin(): Promise<Map<string, { symbol: string; name: string }>> {
  if (nseMasterCache && Date.now() - nseMasterCache.at < NSE_MASTER_CACHE_MS) {
    return nseMasterCache.byIsin;
  }

  const response = await fetchText(NSE_EQUITY_MASTER_URL, {
    "User-Agent": USER_AGENT,
    Accept: "text/csv",
  });
  const text = await response.text();
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim().length > 0);
  const header = lines[0]?.split(",").map((cell) => cell.trim().toUpperCase()) ?? [];
  const symbolIndex = header.indexOf("SYMBOL");
  const nameIndex = header.indexOf("NAME OF COMPANY");
  const seriesIndex = header.indexOf("SERIES");
  const isinIndex = header.indexOf("ISIN NUMBER");
  if (symbolIndex < 0 || nameIndex < 0 || seriesIndex < 0 || isinIndex < 0) {
    throw new Error("NSE equity master did not have the expected columns");
  }

  const byIsin = new Map<string, { symbol: string; name: string }>();
  for (const line of lines.slice(1)) {
    const cells = parseCsvRow(line);
    const symbol = cells[symbolIndex]?.trim().toUpperCase() ?? "";
    const name = cells[nameIndex]?.trim() ?? "";
    const series = cells[seriesIndex]?.trim().toUpperCase() ?? "";
    const isin = cells[isinIndex]?.trim().toUpperCase() ?? "";
    if (!symbol || !name || !isin || (series !== "EQ" && series !== "BE")) continue;
    byIsin.set(isin, { symbol, name });
  }
  nseMasterCache = { at: Date.now(), byIsin };
  return byIsin;
}

async function fetchNseIndexList(key: string, definition: IndexDefinition): Promise<OfficialConstituentList> {
  const filename = definition.filename;
  if (!filename) throw new Error("No official NSE file is configured for this index");
  const sourceUrl = `${NSE_INDEX_BASE_URL}${filename}`;
  const response = await fetchText(sourceUrl, {
    "User-Agent": USER_AGENT,
    Accept: "text/csv",
  });
  const text = await response.text();
  const constituents = parseNseIndexCsv(text, key, definition);
  if (constituents.length === 0) throw new Error("Official NSE index file had no constituents");
  return {
    key,
    indexName: definition.indexName,
    provider: "NSE Indices",
    sourceUrl,
    sourceNote: definition.sourceNote ?? "Official NSE Indices constituent file.",
    sourceAsOf: response.headers.get("last-modified"),
    fetchedAt: new Date().toISOString(),
    constituents,
    hasConstituents: true,
  };
}

async function fetchBseSensex(): Promise<OfficialConstituentList> {
  const [pageResponse, nseByIsin] = await Promise.all([
    fetchText(BSE_SENSEX_URL, {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/xhtml+xml",
      Referer: "https://www.bseindia.com/sensex/code/16/",
    }),
    getNseMasterByIsin(),
  ]);
  const { rows, asOf } = extractBseSensexRows(await pageResponse.text());
  const constituents: OfficialConstituent[] = rows.map((row) => {
    const nseSymbol = nseByIsin.get(row.isin);
    if (!nseSymbol) throw new Error("A BSE Sensex constituent could not be matched to an NSE analysis symbol");
    return {
      symbol: nseSymbol.symbol,
      name: nseSymbol.name,
      exchange: "BSE",
      isin: row.isin,
      securityCode: row.code,
    };
  });
  return {
    key: "SENSEX",
    indexName: "BSE SENSEX",
    provider: "BSE",
    sourceUrl: BSE_SENSEX_URL,
    sourceNote: "Official BSE Sensex constituent table; stock links use NSE symbols matched by ISIN.",
    sourceAsOf: asOf,
    fetchedAt: new Date().toISOString(),
    constituents,
    hasConstituents: true,
  };
}

export function isSupportedConstituentIndex(key: string): boolean {
  return key === "SENSEX" || Object.prototype.hasOwnProperty.call(NSE_INDEXES, key) || Object.prototype.hasOwnProperty.call(NON_STOCK_INDEXES, key);
}

export async function fetchOfficialConstituents(key: string): Promise<OfficialConstituentList> {
  const cacheKey = key.toUpperCase();
  const cached = constituentCache.get(cacheKey);
  if (cached && Date.now() - cached.at < CONSTITUENT_CACHE_MS) return cached.value;

  let value: OfficialConstituentList;
  if (cacheKey === "SENSEX") {
    value = await fetchBseSensex();
  } else {
    const nonStockDescription = NON_STOCK_INDEXES[cacheKey];
    if (nonStockDescription) {
      value = {
        key: cacheKey,
        indexName: "INDIA VIX",
        provider: "NSE Indices",
        sourceUrl: "https://www.niftyindices.com/indices/indian-market-indices",
        sourceNote: nonStockDescription,
        sourceAsOf: null,
        fetchedAt: new Date().toISOString(),
        constituents: [],
        hasConstituents: false,
      };
    } else {
      const definition = NSE_INDEXES[cacheKey];
      if (!definition) throw new Error("Unsupported index key");
      value = await fetchNseIndexList(cacheKey, definition);
    }
  }

  if (constituentCache.size > 64) constituentCache.clear();
  constituentCache.set(cacheKey, { at: Date.now(), value });
  return value;
}