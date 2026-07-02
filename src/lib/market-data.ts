// Realistic mock data for the Indian markets platform.
// Deterministic-ish via seeded PRNG so charts stay stable across renders.

import { NSE_DIRECTORY_UNIQUE } from "./nse-directory";


export type Index = {
  symbol: string;
  name: string;
  value: number;
  change: number;
  changePct: number;
};

export type Stock = {
  symbol: string;
  name: string;
  sector: string;
  industry: string;
  price: number;
  change: number;
  changePct: number;
  marketCap: number; // in crores
  volume: number;
  pe: number;
  pb: number;
  roe: number;
  roce: number;
  divYield: number;
  debtEquity: number;
  bookValue: number;
  eps: number;
  high52: number;
  low52: number;
  aiRating: "Strong Buy" | "Buy" | "Hold" | "Sell" | "Strong Sell";
  buyProb: number;
  sellProb: number;
  holdProb: number;
  scores: {
    financialHealth: number;
    valuation: number;
    growth: number;
    momentum: number;
    quality: number;
    risk: number;
  };
};

export const INDICES: Index[] = [
  { symbol: "NIFTY",     name: "NIFTY 50",     value: 24862.45, change: 142.30, changePct: 0.58 },
  { symbol: "SENSEX",    name: "BSE SENSEX",   value: 81402.18, change: 388.55, changePct: 0.48 },
  { symbol: "BANKNIFTY", name: "BANK NIFTY",   value: 54218.90, change: -86.40, changePct: -0.16 },
  { symbol: "FINNIFTY",  name: "FIN NIFTY",    value: 25710.05, change: 60.10,  changePct: 0.23 },
  { symbol: "MIDCPNIFTY",name: "MIDCAP NIFTY", value: 13422.55, change: 92.40,  changePct: 0.69 },
  { symbol: "INDIAVIX",  name: "INDIA VIX",    value: 13.42,    change: -0.38,  changePct: -2.75 },
];

export const STOCKS: Stock[] = [
  { symbol: "RELIANCE", name: "Reliance Industries", sector: "Energy", industry: "Refineries", price: 2912.40, change: 32.10, changePct: 1.11, marketCap: 1972000, volume: 5_820_140, pe: 27.4, pb: 2.4, roe: 9.1, roce: 11.4, divYield: 0.36, debtEquity: 0.42, bookValue: 1211, eps: 106.3, high52: 3217, low52: 2220, aiRating: "Buy", buyProb: 68, sellProb: 12, holdProb: 20, scores: { financialHealth: 82, valuation: 64, growth: 71, momentum: 76, quality: 88, risk: 38 } },
  { symbol: "TCS", name: "Tata Consultancy Services", sector: "IT", industry: "IT Services", price: 4124.65, change: -18.90, changePct: -0.46, marketCap: 1492000, volume: 2_110_540, pe: 30.1, pb: 14.8, roe: 49.2, roce: 64.1, divYield: 1.4, debtEquity: 0.08, bookValue: 278, eps: 137.2, high52: 4598, low52: 3155, aiRating: "Hold", buyProb: 42, sellProb: 18, holdProb: 40, scores: { financialHealth: 94, valuation: 48, growth: 58, momentum: 52, quality: 96, risk: 24 } },
  { symbol: "HDFCBANK", name: "HDFC Bank", sector: "Financials", industry: "Private Bank", price: 1748.20, change: 11.65, changePct: 0.67, marketCap: 1330000, volume: 8_240_990, pe: 19.2, pb: 2.8, roe: 16.4, roce: 0, divYield: 1.1, debtEquity: 0, bookValue: 623, eps: 91.0, high52: 1840, low52: 1363, aiRating: "Strong Buy", buyProb: 76, sellProb: 8, holdProb: 16, scores: { financialHealth: 90, valuation: 78, growth: 74, momentum: 70, quality: 92, risk: 30 } },
  { symbol: "INFY", name: "Infosys", sector: "IT", industry: "IT Services", price: 1882.10, change: 22.55, changePct: 1.21, marketCap: 781000, volume: 6_120_330, pe: 27.0, pb: 8.9, roe: 32.1, roce: 41.3, divYield: 2.0, debtEquity: 0.10, bookValue: 211, eps: 69.7, high52: 1990, low52: 1352, aiRating: "Buy", buyProb: 64, sellProb: 14, holdProb: 22, scores: { financialHealth: 88, valuation: 60, growth: 66, momentum: 72, quality: 90, risk: 28 } },
  { symbol: "ICICIBANK", name: "ICICI Bank", sector: "Financials", industry: "Private Bank", price: 1268.45, change: 8.30, changePct: 0.66, marketCap: 893000, volume: 7_412_220, pe: 18.4, pb: 3.1, roe: 17.7, roce: 0, divYield: 0.8, debtEquity: 0, bookValue: 408, eps: 68.9, high52: 1361, low52: 970, aiRating: "Buy", buyProb: 70, sellProb: 10, holdProb: 20, scores: { financialHealth: 88, valuation: 70, growth: 78, momentum: 74, quality: 90, risk: 32 } },
  { symbol: "BHARTIARTL", name: "Bharti Airtel", sector: "Telecom", industry: "Telecom Services", price: 1602.80, change: 28.40, changePct: 1.80, marketCap: 922000, volume: 4_310_120, pe: 80.2, pb: 9.6, roe: 12.4, roce: 14.1, divYield: 0.5, debtEquity: 1.8, bookValue: 166, eps: 20.0, high52: 1779, low52: 990, aiRating: "Buy", buyProb: 66, sellProb: 12, holdProb: 22, scores: { financialHealth: 72, valuation: 40, growth: 84, momentum: 80, quality: 78, risk: 44 } },
  { symbol: "ITC", name: "ITC Ltd", sector: "FMCG", industry: "Cigarettes", price: 478.55, change: -1.20, changePct: -0.25, marketCap: 598000, volume: 9_220_440, pe: 26.1, pb: 7.4, roe: 28.9, roce: 38.4, divYield: 3.4, debtEquity: 0.0, bookValue: 64, eps: 18.3, high52: 528, low52: 399, aiRating: "Hold", buyProb: 40, sellProb: 20, holdProb: 40, scores: { financialHealth: 92, valuation: 64, growth: 50, momentum: 44, quality: 94, risk: 22 } },
  { symbol: "SBIN", name: "State Bank of India", sector: "Financials", industry: "PSU Bank", price: 824.30, change: 12.45, changePct: 1.53, marketCap: 735000, volume: 11_980_220, pe: 11.4, pb: 1.7, roe: 16.9, roce: 0, divYield: 1.7, debtEquity: 0, bookValue: 485, eps: 72.3, high52: 912, low52: 600, aiRating: "Buy", buyProb: 62, sellProb: 14, holdProb: 24, scores: { financialHealth: 78, valuation: 84, growth: 70, momentum: 76, quality: 82, risk: 38 } },
  { symbol: "LT", name: "Larsen & Toubro", sector: "Capital Goods", industry: "Construction", price: 3612.40, change: 41.20, changePct: 1.15, marketCap: 497000, volume: 1_310_980, pe: 36.7, pb: 5.2, roe: 14.1, roce: 16.8, divYield: 0.8, debtEquity: 1.1, bookValue: 695, eps: 98.4, high52: 3963, low52: 2965, aiRating: "Buy", buyProb: 64, sellProb: 12, holdProb: 24, scores: { financialHealth: 80, valuation: 56, growth: 76, momentum: 74, quality: 84, risk: 36 } },
  { symbol: "HINDUNILVR", name: "Hindustan Unilever", sector: "FMCG", industry: "Personal Care", price: 2602.15, change: -14.30, changePct: -0.55, marketCap: 611000, volume: 1_010_140, pe: 54.2, pb: 11.4, roe: 20.4, roce: 27.1, divYield: 1.6, debtEquity: 0.0, bookValue: 228, eps: 48.0, high52: 3035, low52: 2172, aiRating: "Hold", buyProb: 38, sellProb: 24, holdProb: 38, scores: { financialHealth: 92, valuation: 42, growth: 48, momentum: 38, quality: 94, risk: 24 } },
  { symbol: "ADANIENT", name: "Adani Enterprises", sector: "Diversified", industry: "Trading & Distribution", price: 2978.80, change: -62.30, changePct: -2.05, marketCap: 339000, volume: 4_810_220, pe: 92.4, pb: 7.1, roe: 8.4, roce: 11.0, divYield: 0.0, debtEquity: 1.6, bookValue: 419, eps: 32.2, high52: 3743, low52: 2200, aiRating: "Sell", buyProb: 22, sellProb: 52, holdProb: 26, scores: { financialHealth: 56, valuation: 28, growth: 82, momentum: 32, quality: 60, risk: 70 } },
  { symbol: "TATAMOTORS", name: "Tata Motors", sector: "Auto", industry: "Cars & UVs", price: 768.40, change: 14.20, changePct: 1.88, marketCap: 281000, volume: 14_220_410, pe: 8.6, pb: 2.7, roe: 33.4, roce: 18.2, divYield: 0.4, debtEquity: 1.0, bookValue: 283, eps: 89.0, high52: 1179, low52: 660, aiRating: "Buy", buyProb: 60, sellProb: 18, holdProb: 22, scores: { financialHealth: 70, valuation: 80, growth: 88, momentum: 64, quality: 74, risk: 48 } },
  { symbol: "MARUTI", name: "Maruti Suzuki", sector: "Auto", industry: "Cars & UVs", price: 11240.55, change: 92.30, changePct: 0.83, marketCap: 353000, volume: 412_220, pe: 27.1, pb: 4.6, roe: 17.4, roce: 22.1, divYield: 1.1, debtEquity: 0.0, bookValue: 2440, eps: 414.8, high52: 13680, low52: 10394, aiRating: "Hold", buyProb: 46, sellProb: 16, holdProb: 38, scores: { financialHealth: 88, valuation: 60, growth: 64, momentum: 58, quality: 88, risk: 30 } },
  { symbol: "AXISBANK", name: "Axis Bank", sector: "Financials", industry: "Private Bank", price: 1162.30, change: -4.20, changePct: -0.36, marketCap: 358000, volume: 6_120_980, pe: 13.2, pb: 2.2, roe: 16.8, roce: 0, divYield: 0.1, debtEquity: 0, bookValue: 531, eps: 88.0, high52: 1340, low52: 950, aiRating: "Buy", buyProb: 58, sellProb: 14, holdProb: 28, scores: { financialHealth: 82, valuation: 76, growth: 72, momentum: 64, quality: 84, risk: 34 } },
  { symbol: "SUNPHARMA", name: "Sun Pharmaceutical", sector: "Pharma", industry: "Pharmaceuticals", price: 1772.40, change: 18.20, changePct: 1.04, marketCap: 425000, volume: 1_810_220, pe: 38.4, pb: 5.6, roe: 15.2, roce: 17.0, divYield: 0.7, debtEquity: 0.1, bookValue: 316, eps: 46.1, high52: 1960, low52: 1180, aiRating: "Buy", buyProb: 62, sellProb: 14, holdProb: 24, scores: { financialHealth: 86, valuation: 56, growth: 70, momentum: 72, quality: 88, risk: 30 } },
  { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank", sector: "Financials", industry: "Private Bank", price: 1742.30, change: -8.50, changePct: -0.49, marketCap: 346000, volume: 2_210_220, pe: 19.4, pb: 3.0, roe: 15.4, roce: 0, divYield: 0.1, debtEquity: 0, bookValue: 582, eps: 89.8, high52: 1953, low52: 1543, aiRating: "Hold", buyProb: 44, sellProb: 18, holdProb: 38, scores: { financialHealth: 88, valuation: 70, growth: 64, momentum: 56, quality: 90, risk: 28 } },
  { symbol: "ASIANPAINT", name: "Asian Paints", sector: "Consumer Discretionary", industry: "Paints", price: 2942.10, change: -38.20, changePct: -1.28, marketCap: 282000, volume: 990_400, pe: 49.8, pb: 13.4, roe: 27.1, roce: 36.4, divYield: 1.2, debtEquity: 0.1, bookValue: 220, eps: 59.1, high52: 3422, low52: 2670, aiRating: "Sell", buyProb: 26, sellProb: 44, holdProb: 30, scores: { financialHealth: 86, valuation: 38, growth: 42, momentum: 30, quality: 90, risk: 36 } },
  { symbol: "WIPRO", name: "Wipro", sector: "IT", industry: "IT Services", price: 528.40, change: 6.70, changePct: 1.28, marketCap: 276000, volume: 5_810_220, pe: 24.2, pb: 3.6, roe: 14.8, roce: 17.4, divYield: 0.2, debtEquity: 0.2, bookValue: 147, eps: 21.8, high52: 580, low52: 374, aiRating: "Hold", buyProb: 46, sellProb: 18, holdProb: 36, scores: { financialHealth: 82, valuation: 62, growth: 54, momentum: 60, quality: 84, risk: 32 } },
  { symbol: "TITAN", name: "Titan Company", sector: "Consumer Discretionary", industry: "Jewellery", price: 3614.20, change: 41.20, changePct: 1.15, marketCap: 321000, volume: 1_410_220, pe: 92.4, pb: 28.4, roe: 31.4, roce: 38.6, divYield: 0.3, debtEquity: 0.6, bookValue: 127, eps: 39.1, high52: 3886, low52: 3056, aiRating: "Buy", buyProb: 58, sellProb: 16, holdProb: 26, scores: { financialHealth: 84, valuation: 36, growth: 84, momentum: 72, quality: 88, risk: 38 } },
  { symbol: "ZOMATO", name: "Zomato", sector: "Internet", industry: "Food Delivery", price: 268.40, change: 8.30, changePct: 3.19, marketCap: 236000, volume: 42_120_220, pe: 312.4, pb: 9.8, roe: 3.2, roce: 4.1, divYield: 0.0, debtEquity: 0.0, bookValue: 27.4, eps: 0.86, high52: 304, low52: 138, aiRating: "Buy", buyProb: 64, sellProb: 18, holdProb: 18, scores: { financialHealth: 70, valuation: 24, growth: 96, momentum: 92, quality: 64, risk: 58 } },
];

export const SECTORS = [
  { name: "IT", change: 1.08 },
  { name: "Banks", change: 0.62 },
  { name: "Auto", change: 1.42 },
  { name: "Pharma", change: 0.88 },
  { name: "FMCG", change: -0.34 },
  { name: "Energy", change: 0.94 },
  { name: "Metals", change: -1.12 },
  { name: "Realty", change: 2.18 },
  { name: "Telecom", change: 1.80 },
  { name: "Capital Goods", change: 1.15 },
  { name: "Consumer Disc.", change: -0.58 },
  { name: "PSU Bank", change: 1.53 },
];

export const NEWS = [
  { id: 1, title: "RBI keeps repo rate unchanged at 6.5%, MPC signals neutral stance", source: "RBI", category: "Policy", time: "12 min ago", impact: "neutral" as const, ai: "Rate-sensitive sectors like autos and realty likely to see short-term relief; banks' NIMs may compress marginally." },
  { id: 2, title: "Reliance Jio announces 5G standalone rollout across 8 new circles", source: "Company", category: "Telecom", time: "34 min ago", impact: "bullish" as const, ai: "Positive for RELIANCE & ancillary tower stocks; mild competitive pressure on BHARTIARTL near-term." },
  { id: 3, title: "FII inflows hit ₹4,210 cr in cash segment — highest in 6 weeks", source: "NSE", category: "Flows", time: "1 hr ago", impact: "bullish" as const, ai: "Renewed FII appetite supports large-cap financials and IT. Watch BANKNIFTY for breakout above 54,500." },
  { id: 4, title: "SEBI tightens disclosure norms for SME IPO promoters", source: "SEBI", category: "Regulation", time: "2 hr ago", impact: "neutral" as const, ai: "Reduces tail-risk in SME segment but may slow IPO pipeline by ~10–15% over the next quarter." },
  { id: 5, title: "Adani Group secures $2.4B port concession in East Africa", source: "Reuters", category: "Company", time: "3 hr ago", impact: "bullish" as const, ai: "Positive for ADANIPORTS long-term throughput; muted near-term impact on group equity given leverage concerns." },
  { id: 6, title: "Q2 results: TCS beats street, Infosys revises FY guidance upward", source: "Earnings", category: "Earnings", time: "4 hr ago", impact: "bullish" as const, ai: "Boosts IT pack sentiment; sector rotation likely from defensives into mid-tier IT names." },
  { id: 7, title: "CPI inflation eases to 4.32% in October, within RBI tolerance band", source: "MOSPI", category: "Macro", time: "5 hr ago", impact: "bullish" as const, ai: "Reduces probability of further tightening; bond yields likely to soften 5–10 bps." },
];

export const ECON_EVENTS = [
  { date: "Today", time: "14:30", event: "US Initial Jobless Claims", importance: 2, forecast: "218K", previous: "221K" },
  { date: "Today", time: "18:00", event: "India Forex Reserves", importance: 3, forecast: "$686.1B", previous: "$682.4B" },
  { date: "Tomorrow", time: "11:30", event: "India CPI YoY", importance: 3, forecast: "4.4%", previous: "4.32%" },
  { date: "Fri", time: "17:00", event: "US Core PPI MoM", importance: 2, forecast: "0.2%", previous: "0.1%" },
  { date: "Mon", time: "10:00", event: "RBI MPC Minutes", importance: 3, forecast: "—", previous: "—" },
];

export const CORPORATE_ACTIONS = [
  { symbol: "INFY", type: "Dividend", value: "₹21/share", exDate: "28 Nov" },
  { symbol: "TCS", type: "Buyback", value: "₹4,500/share", exDate: "Dec 2" },
  { symbol: "HDFCBANK", type: "AGM", value: "Annual Mtg", exDate: "Dec 14" },
  { symbol: "TATAMOTORS", type: "Split", value: "1:2", exDate: "Dec 18" },
];

export const SEBI_NOTICES = [
  { title: "Circular: Revised disclosure norms for related-party transactions", date: "Nov 22", severity: "Medium" as const },
  { title: "Notice: Suspension of trading in 3 microcap entities", date: "Nov 21", severity: "Low" as const },
  { title: "Consultation paper: F&O lot size review", date: "Nov 19", severity: "High" as const },
];

// Deterministic PRNG so chart data is stable per symbol
function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export type Candle = {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
};

export function generateCandles(symbol: string, days = 180, basePrice = 1000): Candle[] {
  const rnd = mulberry32(hashSeed(symbol));
  const out: Candle[] = [];
  let price = basePrice * (0.85 + rnd() * 0.15);
  const now = Date.now();
  for (let i = days; i > 0; i--) {
    const drift = (rnd() - 0.48) * 0.022;
    const vol = 0.012 + rnd() * 0.025;
    const o = price;
    const c = o * (1 + drift);
    const h = Math.max(o, c) * (1 + rnd() * vol);
    const l = Math.min(o, c) * (1 - rnd() * vol);
    out.push({
      t: now - i * 86400000,
      o, h, l, c,
      v: Math.floor(500_000 + rnd() * 6_000_000),
    });
    price = c;
  }
  return out;
}

// Intraday 1-minute bars for an NSE session (09:15 – 15:30 IST ≈ 375 minutes).
export function generateIntraday(symbol: string, closePrice = 1000): Candle[] {
  const rnd = mulberry32(hashSeed(symbol + "_intra"));
  const bars = 375;
  const out: Candle[] = [];
  const d = new Date();
  d.setHours(9, 15, 0, 0);
  const start = d.getTime();
  let price = closePrice * (0.985 + rnd() * 0.01);
  const targetDrift = (closePrice - price) / bars;
  for (let i = 0; i < bars; i++) {
    const noise = (rnd() - 0.5) * closePrice * 0.0018;
    const o = price;
    const c = o + targetDrift + noise;
    const wickVol = closePrice * 0.0009 * (0.4 + rnd());
    const h = Math.max(o, c) + rnd() * wickVol;
    const l = Math.min(o, c) - rnd() * wickVol;
    out.push({
      t: start + i * 60_000,
      o, h, l, c,
      v: Math.floor(8_000 + rnd() * 90_000),
    });
    price = c;
  }
  return out;
}

export function generateForecast(symbol: string, currentPrice: number) {
  const rnd = mulberry32(hashSeed(symbol + "_fc"));
  const horizons = [
    { label: "15m", days: 0.01 },
    { label: "1h",  days: 0.04 },
    { label: "1D",  days: 1 },
    { label: "1W",  days: 7 },
    { label: "1M",  days: 30 },
    { label: "3M",  days: 90 },
    { label: "6M",  days: 180 },
    { label: "1Y",  days: 365 },
    { label: "2Y",  days: 730 },
    { label: "3Y",  days: 1095 },
    { label: "5Y",  days: 1825 },
  ];
  return horizons.map((h) => {
    const trend = (rnd() - 0.42) * 0.0035 * Math.sqrt(h.days);
    const vol = 0.012 * Math.sqrt(h.days);
    const base = currentPrice * (1 + trend);
    const bull = base * (1 + vol * 1.4);
    const bear = base * (1 - vol * 1.4);
    const probUp = 50 + (trend / (vol + 0.001)) * 18;
    return {
      horizon: h.label,
      base: Number(base.toFixed(2)),
      bull: Number(bull.toFixed(2)),
      bear: Number(bear.toFixed(2)),
      confidence: Math.round(58 + rnd() * 32),
      probUp: Math.min(94, Math.max(8, Math.round(probUp))),
      expectedReturn: Number((trend * 100).toFixed(2)),
      volatility: Number((vol * 100).toFixed(2)),
    };
  });
}

export function findStock(symbol: string): Stock | undefined {
  const sym = symbol.toUpperCase();
  const existing = STOCKS.find((s) => s.symbol.toUpperCase() === sym);
  if (existing) return existing;
  // Synthesize a stable record from the directory so unknown symbols still render.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { NSE_DIRECTORY_UNIQUE } = require("./nse-directory") as typeof import("./nse-directory");
  const dir = NSE_DIRECTORY_UNIQUE.find((d) => d.symbol.toUpperCase() === sym);
  if (!dir) return undefined;
  const rnd = mulberry32(hashSeed(sym));
  const price = Number((50 + rnd() * 3950).toFixed(2));
  const changePct = Number(((rnd() - 0.5) * 4).toFixed(2));
  const change = Number(((price * changePct) / 100).toFixed(2));
  const buyProb = Math.round(30 + rnd() * 50);
  const sellProb = Math.round((100 - buyProb) * (0.2 + rnd() * 0.4));
  const holdProb = 100 - buyProb - sellProb;
  const rating: Stock["aiRating"] =
    buyProb > 70 ? "Strong Buy" : buyProb > 55 ? "Buy" : buyProb < 35 ? "Sell" : "Hold";
  return {
    symbol: dir.symbol,
    name: dir.name,
    sector: dir.sector,
    industry: dir.sector,
    price, change, changePct,
    marketCap: Math.round(5000 + rnd() * 400000),
    volume: Math.round(100_000 + rnd() * 9_000_000),
    pe: Number((8 + rnd() * 70).toFixed(1)),
    pb: Number((0.5 + rnd() * 12).toFixed(1)),
    roe: Number((5 + rnd() * 35).toFixed(1)),
    roce: Number((5 + rnd() * 40).toFixed(1)),
    divYield: Number((rnd() * 4).toFixed(2)),
    debtEquity: Number((rnd() * 1.6).toFixed(2)),
    bookValue: Number((price * (0.2 + rnd() * 0.8)).toFixed(0)),
    eps: Number((price / (8 + rnd() * 40)).toFixed(2)),
    high52: Number((price * (1.05 + rnd() * 0.4)).toFixed(2)),
    low52: Number((price * (0.55 + rnd() * 0.3)).toFixed(2)),
    aiRating: rating,
    buyProb, sellProb, holdProb,
    scores: {
      financialHealth: Math.round(50 + rnd() * 45),
      valuation: Math.round(35 + rnd() * 55),
      growth: Math.round(40 + rnd() * 55),
      momentum: Math.round(30 + rnd() * 65),
      quality: Math.round(55 + rnd() * 40),
      risk: Math.round(20 + rnd() * 60),
    },
  };
}

export function topGainers(n = 5) {
  return [...STOCKS].sort((a, b) => b.changePct - a.changePct).slice(0, n);
}
export function topLosers(n = 5) {
  return [...STOCKS].sort((a, b) => a.changePct - b.changePct).slice(0, n);
}
export function trending(n = 6) {
  return [...STOCKS].sort((a, b) => b.volume - a.volume).slice(0, n);
}

export function fmtCr(v: number) {
  if (v >= 100000) return `₹${(v / 100000).toFixed(2)} L Cr`;
  return `₹${v.toLocaleString("en-IN")} Cr`;
}
export function fmtINR(v: number, d = 2) {
  return `₹${v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
}
export function fmtNum(v: number) {
  if (v >= 1e7) return `${(v / 1e7).toFixed(2)}Cr`;
  if (v >= 1e5) return `${(v / 1e5).toFixed(2)}L`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(1)}K`;
  return v.toString();
}
