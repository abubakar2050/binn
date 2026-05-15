import type { Candle } from './types'

/** Public Deriv / Binary.com WebSocket endpoint (demo-style, no token for market data). */
export const DERIV_WS_URL = 'wss://ws.derivws.com/websockets/v3?app_id=1089'

export type DerivMsg = Record<string, unknown>

function asNum(v: unknown): number {
  const n = typeof v === 'string' ? parseFloat(v) : Number(v)
  return Number.isFinite(n) ? n : NaN
}

/** Normalize Deriv candle payloads into lightweight-charts-friendly seconds + OHLC */
export function parseHistoryCandles(msg: DerivMsg): Candle[] {
  const candles = msg.candles as unknown
  if (Array.isArray(candles)) {
    return candles
      .map((c) => {
        const o = c as Record<string, unknown>
        const t = asNum(o.epoch ?? o.time ?? o.open_time)
        return {
          time: Math.floor(t),
          open: asNum(o.open),
          high: asNum(o.high),
          low: asNum(o.low),
          close: asNum(o.close),
        }
      })
      .filter((c) => c.time > 0 && [c.open, c.high, c.low, c.close].every(Number.isFinite))
  }

  const history = msg.history as Record<string, unknown> | undefined
  if (!history) return []

  const times = history.times as unknown
  const open = history.open as unknown
  const high = history.high as unknown
  const low = history.low as unknown
  const close = history.close as unknown

  if (!Array.isArray(times) || !Array.isArray(close)) return []

  const out: Candle[] = []
  for (let i = 0; i < times.length; i++) {
    const t = asNum(times[i])
    out.push({
      time: Math.floor(t),
      open: asNum(Array.isArray(open) ? open[i] : NaN),
      high: asNum(Array.isArray(high) ? high[i] : NaN),
      low: asNum(Array.isArray(low) ? low[i] : NaN),
      close: asNum(close[i]),
    })
  }
  return out.filter((c) => c.time > 0 && [c.open, c.high, c.low, c.close].every(Number.isFinite))
}

export function parseOhlcCandle(ohlc: Record<string, unknown>): Candle | null {
  const t = asNum(ohlc.open_time ?? ohlc.epoch)
  const c = {
    time: Math.floor(t),
    open: asNum(ohlc.open),
    high: asNum(ohlc.high),
    low: asNum(ohlc.low),
    close: asNum(ohlc.close),
  }
  if (!c.time || ![c.open, c.high, c.low, c.close].every(Number.isFinite)) return null
  return c
}

/**
 * Historical + live candles in one request.
 * Deriv does not accept a standalone `ohlc` subscribe; use `subscribe: 1` here instead.
 */
export function requestCandleHistory(
  symbol: string,
  granularity = 60,
  count = 120,
  subscribe = true,
): string {
  return JSON.stringify({
    ticks_history: symbol,
    style: 'candles',
    granularity,
    count,
    end: 'latest',
    ...(subscribe ? { subscribe: 1 as const } : {}),
  })
}

export function forgetStream(subscriptionId: string): string {
  return JSON.stringify({ forget: subscriptionId })
}
