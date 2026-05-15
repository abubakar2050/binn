import {
  CandlestickSeries,
  ColorType,
  createChart,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import { useEffect, useRef } from 'react'
import type { Candle } from '../lib/types'

type Props = {
  candles: Candle[]
  symbol: string
}

export function PriceChart({ candles, symbol }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const prevLenRef = useRef(0)

  useEffect(() => {
    prevLenRef.current = 0
  }, [symbol])

  useEffect(() => {
    const el = host.current
    if (!el) return

    const chart = createChart(el, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#94a3b8',
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(148,163,184,0.08)' },
        horzLines: { color: 'rgba(148,163,184,0.08)' },
      },
      crosshair: { mode: CrosshairMode.Magnet },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.12, bottom: 0.1 },
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 4,
        barSpacing: 5,
      },
      localization: { locale: 'en-US' },
    })

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#2dd4bf',
      downColor: '#fb7185',
      borderUpColor: '#14b8a6',
      borderDownColor: '#f43f5e',
      wickUpColor: '#5eead4',
      wickDownColor: '#fda4af',
    })

    chartRef.current = chart
    seriesRef.current = series

    const applySize = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (w > 0 && h > 0) chart.applyOptions({ width: w, height: h })
    }

    const ro = new ResizeObserver(() => {
      requestAnimationFrame(applySize)
    })
    ro.observe(el)
    requestAnimationFrame(() => {
      applySize()
      requestAnimationFrame(applySize)
    })

    return () => {
      ro.disconnect()
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
      prevLenRef.current = 0
    }
  }, [symbol])

  useEffect(() => {
    const series = seriesRef.current
    if (!series || candles.length === 0) return

    const data = candles.map((c) => ({
      time: c.time as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }))

    const prevLen = prevLenRef.current
    const len = data.length
    const delta = len - prevLen
    const last = data[len - 1]

    const needsFullReload = prevLen === 0 || delta > 2 || delta < 0

    if (needsFullReload) {
      series.setData(data)
      const chart = chartRef.current
      chart?.timeScale().fitContent()
      requestAnimationFrame(() => {
        chart?.timeScale().fitContent()
      })
    } else {
      series.update(last)
    }

    prevLenRef.current = len
  }, [candles, symbol])

  return (
    <div className="relative min-h-[300px] w-full flex-1 sm:min-h-[380px]">
      <div
        ref={host}
        className="absolute inset-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#05080f]/80"
      />
    </div>
  )
}
