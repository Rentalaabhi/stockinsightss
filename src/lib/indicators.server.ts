// Server-only technical-indicator helpers. Pure math on OHLCV arrays.

export type Bar = { t: number; o: number; h: number; l: number; c: number; v: number };

// ---------- Core indicators ----------

export function ema(values: number[], period: number): number[] {
  const k = 2 / (period + 1);
  const out: number[] = [];
  let prev = values[0];
  for (let i = 0; i < values.length; i++) {
    prev = i === 0 ? values[0] : values[i] * k + prev * (1 - k);
    out.push(prev);
  }
  return out;
}

export function sma(values: number[], period: number): number[] {
  const out: number[] = new Array(values.length).fill(NaN);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function rsi(closes: number[], period = 14): number[] {
  const out: number[] = new Array(closes.length).fill(NaN);
  if (closes.length < period + 1) return out;
  let gain = 0, loss = 0;
  for (let i = 1; i <= period; i++) {
    const ch = closes[i] - closes[i - 1];
    if (ch >= 0) gain += ch; else loss -= ch;
  }
  gain /= period; loss /= period;
  out[period] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  for (let i = period + 1; i < closes.length; i++) {
    const ch = closes[i] - closes[i - 1];
    const g = ch > 0 ? ch : 0;
    const l = ch < 0 ? -ch : 0;
    gain = (gain * (period - 1) + g) / period;
    loss = (loss * (period - 1) + l) / period;
    out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  }
  return out;
}

export function macd(closes: number[], fast = 12, slow = 26, signal = 9) {
  const emaFast = ema(closes, fast);
  const emaSlow = ema(closes, slow);
  const macdLine = closes.map((_, i) => emaFast[i] - emaSlow[i]);
  const signalLine = ema(macdLine, signal);
  const hist = macdLine.map((v, i) => v - signalLine[i]);
  return { macdLine, signalLine, hist };
}

// ---------- Signal detectors ----------

export type Signal = {
  type: "breakout" | "breakdown" | "macd_bull_cross" | "macd_bear_cross" |
        "rsi_bull_div" | "rsi_bear_div" | "volume_spike" | "oversold" | "overbought";
  strength: number; // 0-100
  note: string;
};

/** Close breaks above / below the N-bar high/low (excluding current bar). */
export function detectBreakout(bars: Bar[], lookback = 20): Signal | null {
  if (bars.length < lookback + 2) return null;
  const last = bars[bars.length - 1];
  const window = bars.slice(-lookback - 1, -1);
  const hi = Math.max(...window.map((b) => b.h));
  const lo = Math.min(...window.map((b) => b.l));
  if (last.c > hi) {
    const pct = ((last.c - hi) / hi) * 100;
    return { type: "breakout", strength: Math.min(100, 50 + pct * 8), note: `Above ${lookback}D high (₹${hi.toFixed(2)})` };
  }
  if (last.c < lo) {
    const pct = ((lo - last.c) / lo) * 100;
    return { type: "breakdown", strength: Math.min(100, 50 + pct * 8), note: `Below ${lookback}D low (₹${lo.toFixed(2)})` };
  }
  return null;
}

/** MACD histogram crosses zero on the latest bar. */
export function detectMacdCross(closes: number[]): Signal | null {
  if (closes.length < 40) return null;
  const { hist } = macd(closes);
  const a = hist[hist.length - 2];
  const b = hist[hist.length - 1];
  if (!isFinite(a) || !isFinite(b)) return null;
  if (a < 0 && b >= 0) return { type: "macd_bull_cross", strength: 70, note: "MACD crossed above signal" };
  if (a > 0 && b <= 0) return { type: "macd_bear_cross", strength: 70, note: "MACD crossed below signal" };
  return null;
}

/** Volume >= mult × avg volume over lookback bars. */
export function detectVolumeSpike(bars: Bar[], lookback = 20, mult = 2): Signal | null {
  if (bars.length < lookback + 1) return null;
  const window = bars.slice(-lookback - 1, -1);
  const avg = window.reduce((s, b) => s + b.v, 0) / window.length;
  const last = bars[bars.length - 1];
  if (avg <= 0) return null;
  const ratio = last.v / avg;
  if (ratio >= mult) {
    return { type: "volume_spike", strength: Math.min(100, 40 + ratio * 12), note: `Volume ${ratio.toFixed(1)}× 20D avg` };
  }
  return null;
}

/** Classic RSI divergence over the last `window` bars. */
export function detectRsiDivergence(bars: Bar[], window = 30): Signal | null {
  if (bars.length < window + 20) return null;
  const closes = bars.map((b) => b.c);
  const rsiArr = rsi(closes, 14);
  const seg = bars.slice(-window);
  const rsiSeg = rsiArr.slice(-window);
  // Find two lows / two highs on price in this window (first half vs second half).
  const half = Math.floor(window / 2);
  const firstLowIdx = argMin(seg.slice(0, half).map((b) => b.l));
  const secondLowIdx = argMin(seg.slice(half).map((b) => b.l)) + half;
  const firstHighIdx = argMax(seg.slice(0, half).map((b) => b.h));
  const secondHighIdx = argMax(seg.slice(half).map((b) => b.h)) + half;
  // Bullish: price LL, RSI HL
  if (seg[secondLowIdx].l < seg[firstLowIdx].l && rsiSeg[secondLowIdx] > rsiSeg[firstLowIdx] + 3) {
    return { type: "rsi_bull_div", strength: 75, note: "Price lower low, RSI higher low" };
  }
  // Bearish: price HH, RSI LH
  if (seg[secondHighIdx].h > seg[firstHighIdx].h && rsiSeg[secondHighIdx] < rsiSeg[firstHighIdx] - 3) {
    return { type: "rsi_bear_div", strength: 75, note: "Price higher high, RSI lower high" };
  }
  return null;
}

/** Standalone RSI extremes. */
export function detectRsiExtreme(closes: number[]): Signal | null {
  const r = rsi(closes, 14);
  const last = r[r.length - 1];
  if (!isFinite(last)) return null;
  if (last <= 30) return { type: "oversold", strength: Math.min(100, (30 - last) * 3 + 60), note: `RSI ${last.toFixed(1)} (oversold)` };
  if (last >= 70) return { type: "overbought", strength: Math.min(100, (last - 70) * 3 + 60), note: `RSI ${last.toFixed(1)} (overbought)` };
  return null;
}

function argMin(a: number[]): number { let idx = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[idx]) idx = i; return idx; }
function argMax(a: number[]): number { let idx = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[idx]) idx = i; return idx; }

// ---------- Scanner ----------

export type ScanRow = {
  symbol: string;
  name?: string;
  price: number;
  changePct: number;
  rsi: number;
  volume: number;
  avgVolume: number;
  signals: Signal[];
  score: number;
};

export function runScan(symbol: string, name: string | undefined, bars: Bar[]): ScanRow | null {
  if (bars.length < 40) return null;
  const closes = bars.map((b) => b.c);
  const last = bars[bars.length - 1];
  const prev = bars[bars.length - 2];
  const r = rsi(closes, 14);
  const lastRsi = r[r.length - 1];
  const avgVol = bars.slice(-21, -1).reduce((s, b) => s + b.v, 0) / 20;

  const detectors: (Signal | null)[] = [
    detectBreakout(bars, 20),
    detectMacdCross(closes),
    detectVolumeSpike(bars, 20, 2),
    detectRsiDivergence(bars, 30),
    detectRsiExtreme(closes),
  ];
  const signals = detectors.filter((s): s is Signal => s !== null);
  if (!signals.length) return null;

  const score = signals.reduce((s, sig) => s + sig.strength, 0) + signals.length * 5;
  return {
    symbol,
    name,
    price: last.c,
    changePct: prev.c ? ((last.c - prev.c) / prev.c) * 100 : 0,
    rsi: isFinite(lastRsi) ? lastRsi : 50,
    volume: last.v,
    avgVolume: avgVol,
    signals,
    score,
  };
}
