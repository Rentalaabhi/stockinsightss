// Server-only client for NSE's public Streamable HTTP MCP endpoints.
import { resolveAlias } from "@/lib/yahoo.server";

const LIVE_MCP_URL = "https://mcp.nseindia.in/cmmkt/mcp";
const HISTORY_MCP_URL = "https://mcp.nseindia.in/bhavcopy/cm/mcp";
const MCP_PROTOCOL_VERSION = "2024-11-05";
const REQUEST_TIMEOUT_MS = 12_000;
const NSE_QUOTE_CACHE_MS = 15_000;
const FAILED_QUOTE_CACHE_MS = 10_000;

type RpcEnvelope = {
  id?: unknown;
  result?: unknown;
  error?: { code?: number; message?: string };
};

type RpcRequest = {
  jsonrpc: "2.0";
  id?: number;
  method: string;
  params?: Record<string, unknown>;
};

type SessionEntry = { sessionId: string | null; at: number };
type ToolCacheEntry = { value: unknown; at: number };

export type NseQuote = {
  symbol: string;
  name?: string;
  price: number;
  change: number;
  changePct: number;
  prevClose: number;
  high?: number;
  low?: number;
  volume?: number;
  high52?: number;
  low52?: number;
  source: "NSE";
  asOf?: string;
};

export type NseDailyCandle = {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

const sessions = new Map<string, SessionEntry>();
const pendingSessions = new Map<string, Promise<string | null>>();
const toolCache = new Map<string, ToolCacheEntry>();
const quoteCache = new Map<string, { quote: NseQuote | null; at: number }>();
let requestId = 0;

class McpHttpError extends Error {
  constructor(readonly status: number) {
    super(`NSE data request failed (${status})`);
    this.name = "McpHttpError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function parseMessages(body: string, contentType: string): RpcEnvelope[] {
  if (!contentType.includes("text/event-stream")) {
    try {
      const parsed: unknown = JSON.parse(body);
      return isRecord(parsed) ? [parsed as RpcEnvelope] : [];
    } catch {
      return [];
    }
  }

  const messages: RpcEnvelope[] = [];
  for (const block of body.split(/\r?\n\r?\n/)) {
    const data = block
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .join("\n");
    if (!data || data === "[DONE]") continue;
    try {
      const parsed: unknown = JSON.parse(data);
      if (isRecord(parsed)) messages.push(parsed as RpcEnvelope);
    } catch {
      // Ignore non-JSON SSE events; the matching JSON-RPC response is required below.
    }
  }
  return messages;
}

async function sendRpc(
  endpoint: string,
  payload: RpcRequest,
  sessionId: string | null,
): Promise<{ message: RpcEnvelope | null; sessionId: string | null }> {
  const headers: Record<string, string> = {
    Accept: "application/json, text/event-stream",
    "Content-Type": "application/json",
    "MCP-Protocol-Version": MCP_PROTOCOL_VERSION,
  };
  if (sessionId) headers["MCP-Session-Id"] = sessionId;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const body = await response.text();
    if (!response.ok) throw new McpHttpError(response.status);

    const messages = parseMessages(body, response.headers.get("content-type") ?? "");
    const message = payload.id === undefined
      ? null
      : messages.find((item) => item.id === payload.id) ?? null;
    if (payload.id !== undefined && !message) {
      throw new Error("NSE data server returned no matching response");
    }
    return {
      message,
      sessionId: response.headers.get("mcp-session-id") ?? sessionId,
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function initializeSession(endpoint: string): Promise<string | null> {
  const initialized = await sendRpc(
    endpoint,
    {
      jsonrpc: "2.0",
      id: ++requestId,
      method: "initialize",
      params: {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: "nova-insights", version: "1.0.0" },
      },
    },
    null,
  );
  if (initialized.message?.error) {
    throw new Error(initialized.message.error.message ?? "NSE MCP initialization failed");
  }
  if (!initialized.message?.result) throw new Error("NSE MCP initialization returned no result");

  await sendRpc(
    endpoint,
    { jsonrpc: "2.0", method: "notifications/initialized" },
    initialized.sessionId,
  );
  sessions.set(endpoint, { sessionId: initialized.sessionId, at: Date.now() });
  return initialized.sessionId;
}

async function getSession(endpoint: string): Promise<string | null> {
  const existing = sessions.get(endpoint);
  if (existing && Date.now() - existing.at < 10 * 60 * 1000) return existing.sessionId;

  let pending = pendingSessions.get(endpoint);
  if (!pending) {
    pending = initializeSession(endpoint);
    pendingSessions.set(endpoint, pending);
  }
  try {
    return await pending;
  } finally {
    if (pendingSessions.get(endpoint) === pending) pendingSessions.delete(endpoint);
  }
}

async function callTool(
  endpoint: string,
  tool: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const sessionId = await getSession(endpoint);
    try {
      const response = await sendRpc(
        endpoint,
        {
          jsonrpc: "2.0",
          id: ++requestId,
          method: "tools/call",
          params: { name: tool, arguments: args },
        },
        sessionId,
      );
      const message = response.message;
      if (message?.error) throw new Error(message.error.message ?? "NSE tool call failed");
      if (!isRecord(message?.result)) throw new Error("NSE tool returned an invalid result");
      const result = message.result;
      if (result["isError"] === true) throw new Error("NSE tool could not return market data");
      const content = result["content"];
      if (!Array.isArray(content)) throw new Error("NSE tool returned no data");
      const textItem = content.find((item) => isRecord(item) && item["type"] === "text");
      if (!isRecord(textItem) || typeof textItem["text"] !== "string") {
        throw new Error("NSE tool returned no readable data");
      }
      return JSON.parse(textItem["text"]) as unknown;
    } catch (error) {
      if (attempt === 0 && error instanceof McpHttpError && (error.status === 400 || error.status === 404)) {
        sessions.delete(endpoint);
        continue;
      }
      throw error;
    }
  }
  throw new Error("NSE data request failed");
}

async function cachedToolCall(
  endpoint: string,
  tool: string,
  args: Record<string, unknown>,
  ttlMs: number,
): Promise<unknown> {
  const cacheKey = `${endpoint}|${tool}|${JSON.stringify(args)}`;
  const hit = toolCache.get(cacheKey);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value;

  const value = await callTool(endpoint, tool, args);
  if (toolCache.size > 3000) toolCache.clear();
  toolCache.set(cacheKey, { value, at: Date.now() });
  return value;
}

const INDEX_SYMBOLS = new Set([
  "NIFTY", "NIFTY50", "BANKNIFTY", "NIFTYBANK", "FINNIFTY", "MIDCPNIFTY",
  "NIFTYNXT50", "SENSEX", "INDIAVIX",
]);

export function isNseEquitySymbol(symbol: string): boolean {
  const value = symbol.trim().toUpperCase();
  if (!value || value.endsWith(".BO") || value.startsWith("^")) return false;
  const bare = value.replace(/\.NS$/i, "");
  if (INDEX_SYMBOLS.has(bare) || bare.includes(" ")) return false;
  return /^[A-Z0-9&_-]{1,24}$/.test(bare);
}

export async function fetchNseQuote(symbol: string): Promise<NseQuote | null> {
  const requested = symbol.trim();
  if (!isNseEquitySymbol(requested)) return null;
  const cacheKey = requested.toUpperCase();
  const cached = quoteCache.get(cacheKey);
  const ttl = cached?.quote ? NSE_QUOTE_CACHE_MS : FAILED_QUOTE_CACHE_MS;
  if (cached && Date.now() - cached.at < ttl) return cached.quote;

  const resolved = resolveAlias(requested).replace(/\.(NS|BO)$/i, "").toUpperCase();
  try {
    const raw = await cachedToolCall(
      LIVE_MCP_URL,
      "cm_get_stock_quote",
      { symbol: resolved },
      NSE_QUOTE_CACHE_MS,
    );
    if (!isRecord(raw) || !isRecord(raw["stock"])) {
      quoteCache.set(cacheKey, { quote: null, at: Date.now() });
      return null;
    }
    const stock = raw["stock"];
    const price = finiteNumber(stock["lastTradedPrice"]);
    if (price === undefined || price <= 0) {
      quoteCache.set(cacheKey, { quote: null, at: Date.now() });
      return null;
    }
    const prevClose = finiteNumber(stock["preClosePrice"]) ?? price;
    const quote: NseQuote = {
      symbol: requested,
      name: typeof stock["symbol"] === "string" ? stock["symbol"] : resolved,
      price,
      prevClose,
      change: finiteNumber(stock["change"]) ?? price - prevClose,
      changePct: finiteNumber(stock["perChange"]) ?? (prevClose ? ((price - prevClose) / prevClose) * 100 : 0),
      source: "NSE",
    };
    const high = finiteNumber(stock["highPrice"]);
    const low = finiteNumber(stock["lowPrice"]);
    const volume = finiteNumber(stock["volume"]);
    const high52 = finiteNumber(stock["fiftyTwoWeekHigh"]);
    const low52 = finiteNumber(stock["fiftyTwoWeekLow"]);
    const asOf = typeof stock["latestTimestamp"] === "string"
      ? stock["latestTimestamp"]
      : typeof raw["updatedAt"] === "string" ? raw["updatedAt"] : undefined;
    if (high !== undefined) quote.high = high;
    if (low !== undefined) quote.low = low;
    if (volume !== undefined) quote.volume = volume;
    if (high52 !== undefined && high52 > 0) quote.high52 = high52;
    if (low52 !== undefined && low52 > 0) quote.low52 = low52;
    if (asOf !== undefined) quote.asOf = asOf;
    quoteCache.set(cacheKey, { quote, at: Date.now() });
    return quote;
  } catch {
    quoteCache.set(cacheKey, { quote: null, at: Date.now() });
    return null;
  }
}

export async function fetchNseQuotes(symbols: string[]): Promise<NseQuote[]> {
  const eligible = [...new Set(symbols.filter(isNseEquitySymbol))];
  const quotes: NseQuote[] = [];
  const concurrency = 4;
  for (let i = 0; i < eligible.length; i += concurrency) {
    const batch = eligible.slice(i, i + concurrency);
    const result = await Promise.all(batch.map((symbol) => fetchNseQuote(symbol)));
    for (const quote of result) {
      if (quote) quotes.push(quote);
    }
  }
  return quotes;
}

function shiftDateByMonths(date: string, monthDelta: number): string {
  const [yearText, monthText, dayText] = date.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const firstOfMonth = new Date(Date.UTC(year, month - 1 + monthDelta, 1));
  const lastDayOfMonth = new Date(
    Date.UTC(firstOfMonth.getUTCFullYear(), firstOfMonth.getUTCMonth() + 1, 0),
  ).getUTCDate();
  firstOfMonth.setUTCDate(Math.min(day, lastDayOfMonth));
  return firstOfMonth.toISOString().slice(0, 10);
}

function parseHistoryRows(value: unknown): NseDailyCandle[] {
  if (!isRecord(value) || !Array.isArray(value["data"])) return [];
  const rows: NseDailyCandle[] = [];
  for (const item of value["data"]) {
    if (!isRecord(item) || typeof item["date"] !== "string") continue;
    const open = finiteNumber(item["open"]);
    const high = finiteNumber(item["high"]);
    const low = finiteNumber(item["low"]);
    const close = finiteNumber(item["close"]);
    const volume = finiteNumber(item["volume"]);
    if (open === undefined || high === undefined || low === undefined || close === undefined) continue;
    if (open <= 0 || high <= 0 || low <= 0 || close <= 0) continue;
    rows.push({ date: item["date"], open, high, low, close, volume: volume ?? 0 });
  }
  return rows;
}

export async function fetchNseDailyHistory(
  symbol: string,
  months: number,
): Promise<NseDailyCandle[]> {
  if (!isNseEquitySymbol(symbol) || !Number.isInteger(months) || months < 1 || months > 60) return [];
  const resolved = resolveAlias(symbol).replace(/\.(NS|BO)$/i, "").toUpperCase();
  const endDate = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
  const chunkCount = Math.ceil(months / 3);
  const chunks: Array<{ months: number; endDate: string }> = [];
  for (let index = 0; index < chunkCount; index += 1) {
    const chunkMonths = Math.min(3, months - index * 3);
    chunks.push({ months: chunkMonths, endDate: shiftDateByMonths(endDate, -index * 3) });
  }

  const collected: NseDailyCandle[] = [];
  const concurrency = 4;
  for (let i = 0; i < chunks.length; i += concurrency) {
    const batch = chunks.slice(i, i + concurrency);
    const results = await Promise.all(batch.map(async (chunk) => {
      const raw = await cachedToolCall(
        HISTORY_MCP_URL,
        "get_stock_history",
        { symbol: resolved, months: chunk.months, endDate: chunk.endDate },
        60 * 60 * 1000,
      );
      return parseHistoryRows(raw);
    }).map((promise) => promise.catch(() => [] as NseDailyCandle[])));
    for (const rows of results) collected.push(...rows);
  }

  const byDate = new Map<string, NseDailyCandle>();
  for (const candle of collected) byDate.set(candle.date, candle);
  return [...byDate.values()].sort((left, right) => left.date.localeCompare(right.date));
}