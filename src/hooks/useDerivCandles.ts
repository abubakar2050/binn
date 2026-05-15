import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  DERIV_WS_URL,
  forgetStream,
  parseHistoryCandles,
  parseOhlcCandle,
  requestCandleHistory,
  type DerivMsg,
} from '../lib/derivWs'
import type { Candle, ConnectionState } from '../lib/types'

function mergeCandleList(prev: Candle[], next: Candle): Candle[] {
  if (prev.length === 0) return [next]
  const copy = [...prev]
  const last = copy[copy.length - 1]
  if (last.time === next.time) {
    copy[copy.length - 1] = next
    return copy
  }
  if (next.time > last.time) {
    copy.push(next)
    return copy.slice(-500)
  }
  const idx = copy.findIndex((c) => c.time === next.time)
  if (idx >= 0) {
    copy[idx] = next
    return copy
  }
  copy.push(next)
  return copy.sort((a, b) => a.time - b.time).slice(-500)
}

function replaceHistory(prev: Candle[], history: Candle[]): Candle[] {
  if (history.length === 0) return prev
  const map = new Map<number, Candle>()
  for (const c of prev) map.set(c.time, c)
  for (const c of history) map.set(c.time, c)
  return Array.from(map.values()).sort((a, b) => a.time - b.time).slice(-500)
}

function shutdownSocket(
  ws: WebSocket | null,
  subId: string | null,
  clearReconnect: () => void,
  clearPing: () => void,
) {
  clearReconnect()
  clearPing()
  if (ws && ws.readyState === WebSocket.OPEN) {
    if (subId) {
      try {
        ws.send(forgetStream(subId))
      } catch {
        /* ignore */
      }
    }
    try {
      ws.close()
    } catch {
      /* ignore */
    }
  }
}

/** Pass `null` symbol to stay disconnected (e.g. before user taps Analyze). */
export function useDerivCandles(
  symbol: string | null,
  granularitySec = 60,
  /** Bump to force a new stream (same symbol, new analysis). */
  streamKey = 0,
) {
  const [candles, setCandles] = useState<Candle[]>([])
  const [connection, setConnection] = useState<ConnectionState>('idle')
  const [lastError, setLastError] = useState<string | null>(null)
  const [candleOpenTime, setCandleOpenTime] = useState<number | null>(null)
  const subIdRef = useRef<string | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pingTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const manualClose = useRef(false)

  const captureSubscriptionId = (msg: DerivMsg) => {
    const sub = msg.subscription as { id?: string } | undefined
    if (sub?.id) subIdRef.current = sub.id
  }

  const clearReconnect = () => {
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current)
      reconnectTimer.current = null
    }
  }

  const clearPing = () => {
    if (pingTimer.current) {
      clearInterval(pingTimer.current)
      pingTimer.current = null
    }
  }

  const connect = useCallback(() => {
    if (!symbol) return

    manualClose.current = false
    clearReconnect()
    clearPing()
    setLastError(null)
    setConnection((c) => (c === 'live' ? c : 'connecting'))

    const ws = new WebSocket(DERIV_WS_URL)
    wsRef.current = ws

    ws.onopen = () => {
      setConnection('live')
      ws.send(requestCandleHistory(symbol, granularitySec, 160, true))

      clearPing()
      pingTimer.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(JSON.stringify({ ping: 1 }))
          } catch {
            /* ignore */
          }
        }
      }, 25_000)
    }

    ws.onmessage = (ev) => {
      let msg: DerivMsg
      try {
        msg = JSON.parse(ev.data as string) as DerivMsg
      } catch {
        return
      }

      captureSubscriptionId(msg)

      if (msg.error) {
        const err = msg.error as { message?: string }
        setLastError(err?.message ?? 'Unknown API error')
        setConnection('error')
        return
      }

      const msgType = msg.msg_type as string | undefined

      const historyBatch = parseHistoryCandles(msg)
      if (
        historyBatch.length &&
        (msgType === 'history' ||
          msgType === 'candles' ||
          msg.candles ||
          (msg.history && typeof msg.history === 'object'))
      ) {
        setCandles((prev) => replaceHistory(prev, historyBatch))
        const last = historyBatch[historyBatch.length - 1]
        setCandleOpenTime(last.time)
        return
      }

      if (msgType === 'ohlc') {
        const ohlc = msg.ohlc as Record<string, unknown> | undefined
        if (ohlc) {
          const c = parseOhlcCandle(ohlc)
          if (c) {
            setCandles((prev) => mergeCandleList(prev, c))
            setCandleOpenTime(c.time)
          }
        }
      }
    }

    ws.onerror = () => {
      setLastError('WebSocket error')
      setConnection('error')
    }

    ws.onclose = () => {
      clearPing()
      wsRef.current = null
      if (manualClose.current) {
        setConnection('idle')
        return
      }
      setConnection('reconnecting')
      reconnectTimer.current = setTimeout(() => {
        connect()
      }, 2500)
    }
  }, [symbol, granularitySec, streamKey])

  useEffect(() => {
    if (!symbol) {
      manualClose.current = true
      shutdownSocket(wsRef.current, subIdRef.current, clearReconnect, clearPing)
      wsRef.current = null
      subIdRef.current = null
      setCandles([])
      setCandleOpenTime(null)
      setConnection('idle')
      setLastError(null)
      return
    }

    manualClose.current = false
    setCandles([])
    setCandleOpenTime(null)
    connect()

    return () => {
      manualClose.current = true
      clearReconnect()
      clearPing()
      const ws = wsRef.current
      const sid = subIdRef.current
      if (ws && ws.readyState === WebSocket.OPEN && sid) {
        try {
          ws.send(forgetStream(sid))
        } catch {
          /* ignore */
        }
      }
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.close()
        } catch {
          /* ignore */
        }
      }
      wsRef.current = null
      subIdRef.current = null
    }
  }, [symbol, connect, streamKey])

  const livePrice = useMemo(() => {
    if (!candles.length) return null
    return candles[candles.length - 1].close
  }, [candles])

  return {
    candles,
    connection,
    lastError,
    livePrice,
    candleOpenTime,
    granularitySec,
  }
}
