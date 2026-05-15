import { useEffect, useMemo, useState } from 'react'
import type { SignalResult } from '../lib/signalEngine'

export type HeldSignalState = {
  result: SignalResult
  until: number
} | null

const HOLD_MS = 60_000

/**
 * After a BUY or SELL is shown, keep that snapshot on screen until:
 *   max(now + 60s, current candle close)
 * so the UI does not flip to NEUTRAL while the forming candle repaints.
 */
export function useHeldSignal(
  raw: SignalResult | null,
  candleOpenTime: number | null,
  granularitySec: number,
  sessionKey: number,
) {
  const [held, setHeld] = useState<HeldSignalState>(null)
  const [pulse, setPulse] = useState(0)

  useEffect(() => {
    setHeld(null)
  }, [sessionKey])

  useEffect(() => {
    const id = window.setInterval(() => setPulse((n) => n + 1), 500)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const now = Date.now()
    const candleEndMs =
      candleOpenTime != null
        ? (candleOpenTime + granularitySec) * 1000
        : now + granularitySec * 1000
    const lockUntil = Math.max(now + HOLD_MS, candleEndMs)

    if (!raw) {
      setHeld((h) => {
        if (!h) return null
        return now >= h.until ? null : h
      })
      return
    }

    if (raw.signal === 'BUY' || raw.signal === 'SELL') {
      setHeld((h) => {
        if (!h || now >= h.until) {
          return { result: raw, until: lockUntil }
        }
        if (raw.signal !== h.result.signal) {
          return h
        }
        return { result: raw, until: h.until }
      })
      return
    }

    setHeld((h) => {
      if (!h) return null
      if (now >= h.until) return null
      return h
    })
  }, [raw, candleOpenTime, granularitySec])

  const display = useMemo(() => {
    const now = Date.now()
    if (held && now < held.until && held.result.signal !== 'NEUTRAL') {
      return held.result
    }
    return raw
  }, [held, raw, pulse])

  const holdActive = useMemo(() => {
    if (!display || !raw) return false
    return (
      display.signal !== 'NEUTRAL' &&
      (raw.signal === 'NEUTRAL' || raw.signal !== display.signal)
    )
  }, [display, raw])

  return { display, raw, holdActive }
}
