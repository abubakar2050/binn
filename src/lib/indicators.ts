import type { Candle } from './types'

function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length
}

function stdev(values: number[]): number {
  const m = mean(values)
  const v = mean(values.map((x) => (x - m) ** 2))
  return Math.sqrt(v)
}

/** Wilder's RSI (period 14 default) */
export function rsi(closes: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = closes.map(() => null)
  if (closes.length < period + 1) return out

  let gains = 0
  let losses = 0
  for (let i = 1; i <= period; i++) {
    const ch = closes[i] - closes[i - 1]
    if (ch >= 0) gains += ch
    else losses -= ch
  }
  let avgGain = gains / period
  let avgLoss = losses / period

  const rs = avgLoss === 0 ? 100 : avgGain / avgLoss
  out[period] = 100 - 100 / (1 + rs)

  for (let i = period + 1; i < closes.length; i++) {
    const ch = closes[i] - closes[i - 1]
    const g = ch > 0 ? ch : 0
    const l = ch < 0 ? -ch : 0
    avgGain = (avgGain * (period - 1) + g) / period
    avgLoss = (avgLoss * (period - 1) + l) / period
    const RS = avgLoss === 0 ? 100 : avgGain / avgLoss
    out[i] = 100 - 100 / (1 + RS)
  }
  return out
}

export function ema(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = values.map(() => null)
  if (values.length < period) return out
  const k = 2 / (period + 1)
  let prev = mean(values.slice(0, period))
  out[period - 1] = prev
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k)
    out[i] = prev
  }
  return out
}

export function sma(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = values.map(() => null)
  for (let i = period - 1; i < values.length; i++) {
    out[i] = mean(values.slice(i - period + 1, i + 1))
  }
  return out
}

export type Bollinger = { upper: number | null; middle: number | null; lower: number | null }

export function bollinger(
  closes: number[],
  period = 20,
  mult = 2,
): { upper: (number | null)[]; middle: (number | null)[]; lower: (number | null)[] } {
  const middle = sma(closes, period)
  const upper: (number | null)[] = closes.map(() => null)
  const lower: (number | null)[] = closes.map(() => null)
  for (let i = period - 1; i < closes.length; i++) {
    const m = middle[i]
    if (m == null) continue
    const sd = stdev(closes.slice(i - period + 1, i + 1))
    upper[i] = m + mult * sd
    lower[i] = m - mult * sd
  }
  return { upper, middle, lower }
}

/** Stochastic (14,3,3): %K and %D as TradingView-style smoothed */
export function stochastic(
  candles: Candle[],
  kPeriod = 14,
  smoothK = 3,
  smoothD = 3,
): { k: (number | null)[]; d: (number | null)[] } {
  const highs = candles.map((c) => c.high)
  const lows = candles.map((c) => c.low)
  const closes = candles.map((c) => c.close)
  const raw: (number | null)[] = closes.map(() => null)

  for (let i = kPeriod - 1; i < candles.length; i++) {
    const hh = Math.max(...highs.slice(i - kPeriod + 1, i + 1))
    const ll = Math.min(...lows.slice(i - kPeriod + 1, i + 1))
    const denom = hh - ll
    raw[i] = denom === 0 ? 50 : (100 * (closes[i] - ll)) / denom
  }

  const smooth = (series: (number | null)[], len: number): (number | null)[] => {
    const s: (number | null)[] = series.map(() => null)
    for (let i = 0; i < series.length; i++) {
      const slice: number[] = []
      for (let j = 0; j < len; j++) {
        const v = series[i - j]
        if (v != null) slice.push(v)
      }
      if (slice.length === len) s[i] = mean(slice)
    }
    return s
  }

  const k = smooth(raw, smoothK)
  const d = smooth(k, smoothD)
  return { k, d }
}

export function lastNonNull<T>(arr: (T | null)[]): T | null {
  for (let i = arr.length - 1; i >= 0; i--) {
    if (arr[i] != null) return arr[i] as T
  }
  return null
}
