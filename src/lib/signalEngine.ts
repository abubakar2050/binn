import type { Candle } from './types'
import { bollinger, ema, lastNonNull, rsi, stochastic } from './indicators'

export type TradeSignal = 'BUY' | 'SELL' | 'NEUTRAL'

export type SignalResult = {
  signal: TradeSignal
  strength: 'strong' | 'moderate'
  headline: string
  detail: string
  metrics: {
    rsi: number | null
    ema9: number | null
    ema21: number | null
    stochK: number | null
    stochD: number | null
    bbUpper: number | null
    bbLower: number | null
    bbMiddle: number | null
    close: number | null
  }
  confluence: {
    buy: number
    sell: number
    buyReasons: string[]
    sellReasons: string[]
  }
}

const MIN_CANDLES = 60

/**
 * Confluence-based signal:
 * - Primary: RSI &lt; 30 + close below lower Bollinger (CALL), or RSI &gt; 70 + close above upper band (PUT).
 * - Requires **both** stochastic and EMA confirmations (no single-leg or lean trades).
 */
export function computeSignal(candles: Candle[]): SignalResult | null {
  if (candles.length < MIN_CANDLES) return null

  const closes = candles.map((c) => c.close)
  const last = candles[candles.length - 1]
  const close = last.close

  const rsiSeries = rsi(closes, 14)
  const ema9 = ema(closes, 9)
  const ema21 = ema(closes, 21)
  const bb = bollinger(closes, 20, 2)
  const st = stochastic(candles, 14, 3, 3)

  const r = lastNonNull(rsiSeries)
  const e9 = lastNonNull(ema9)
  const e21 = lastNonNull(ema21)
  const bu = lastNonNull(bb.upper)
  const bl = lastNonNull(bb.lower)
  const bm = lastNonNull(bb.middle)
  const sk = lastNonNull(st.k)
  const sd = lastNonNull(st.d)

  const buyReasons: string[] = []
  const sellReasons: string[] = []
  let buyVotes = 0
  let sellVotes = 0

  const primaryBuy = r != null && r < 30 && close < (bl ?? Infinity)
  const primarySell = r != null && r > 70 && close > (bu ?? -Infinity)

  const stochConfirmBuy = sk != null && sk < 32 && sd != null && sd < 36
  const stochConfirmSell = sk != null && sk > 68 && sd != null && sd > 64

  const emaConfirmBuy = e9 != null && e21 != null && e9 < e21
  const emaConfirmSell = e9 != null && e21 != null && e9 > e21

  if (r != null && r < 32) {
    buyVotes++
    buyReasons.push(`RSI oversold (${r.toFixed(1)})`)
  }
  if (bl != null && close < bl) {
    buyVotes++
    buyReasons.push('Close below lower Bollinger')
  }
  if (stochConfirmBuy) {
    buyVotes++
    buyReasons.push('Stochastic oversold cluster')
  }
  if (emaConfirmBuy) {
    buyVotes++
    buyReasons.push('EMA9 < EMA21')
  }

  if (r != null && r > 68) {
    sellVotes++
    sellReasons.push(`RSI overbought (${r.toFixed(1)})`)
  }
  if (bu != null && close > bu) {
    sellVotes++
    sellReasons.push('Close above upper Bollinger')
  }
  if (stochConfirmSell) {
    sellVotes++
    sellReasons.push('Stochastic overbought cluster')
  }
  if (emaConfirmSell) {
    sellVotes++
    sellReasons.push('EMA9 > EMA21')
  }

  const extraBuyConfirm = (stochConfirmBuy ? 1 : 0) + (emaConfirmBuy ? 1 : 0)
  const extraSellConfirm = (stochConfirmSell ? 1 : 0) + (emaConfirmSell ? 1 : 0)

  let signal: TradeSignal = 'NEUTRAL'
  let strength: SignalResult['strength'] = 'moderate'
  let headline = 'No trade'
  let detail =
    'Waiting for aligned extremes: RSI and Bollinger must agree, with both stochastic and EMA confirmation.'

  /** Require both confirming legs (stochastic + EMA) — no “lean” trades. */
  if (primaryBuy && extraBuyConfirm >= 2) {
    signal = 'BUY'
    strength = buyVotes >= 4 ? 'strong' : 'moderate'
    headline = 'CALL — next 1m'
    detail =
      'Oversold confluence: RSI and price at the lower band with stochastic and EMA confirmation.'
  } else if (primarySell && extraSellConfirm >= 2) {
    signal = 'SELL'
    strength = sellVotes >= 4 ? 'strong' : 'moderate'
    headline = 'PUT — next 1m'
    detail =
      'Overbought confluence: RSI and price at the upper band with stochastic and EMA confirmation.'
  }

  return {
    signal,
    strength,
    headline,
    detail,
    metrics: {
      rsi: r,
      ema9: e9,
      ema21: e21,
      stochK: sk,
      stochD: sd,
      bbUpper: bu,
      bbLower: bl,
      bbMiddle: bm,
      close,
    },
    confluence: { buy: buyVotes, sell: sellVotes, buyReasons, sellReasons },
  }
}
