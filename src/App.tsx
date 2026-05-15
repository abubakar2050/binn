import { motion } from 'framer-motion'
import { LineChart, Loader2, RefreshCw, Wifi, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { CandleCountdown } from './components/CandleCountdown'
import { ConfluenceCard } from './components/ConfluenceCard'
import { MetricsStrip } from './components/MetricsStrip'
import { PredictionPanel } from './components/PredictionPanel'
import { PriceChart } from './components/PriceChart'
import { RiskDisclaimer } from './components/RiskDisclaimer'
import { SearchablePairSelect } from './components/SearchablePairSelect'
import { useDerivCandles } from './hooks/useDerivCandles'
import { useHeldSignal } from './hooks/useHeldSignal'
import { ASSETS, type MarketAsset } from './lib/assets'
import { computeSignal } from './lib/signalEngine'

const MIN_BARS = 60

type Session = {
  asset: MarketAsset
  runKey: number
  startedAt: number
}

type Phase = 'idle' | 'loading' | 'ready' | 'error'

export default function App() {
  const [draft, setDraft] = useState<MarketAsset>(ASSETS[0])
  const [session, setSession] = useState<Session | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')

  const activeSymbol = session?.asset.symbol ?? null
  const { candles, connection, lastError, livePrice, candleOpenTime, granularitySec } =
    useDerivCandles(activeSymbol, 60, session?.runKey ?? 0)

  const rawSignal = useMemo(() => computeSignal(candles), [candles])
  const { display: signal, holdActive } = useHeldSignal(
    rawSignal,
    candleOpenTime,
    granularitySec,
    session?.runKey ?? 0,
  )

  const analyze = useCallback(() => {
    setPhase('loading')
    setSession({
      asset: draft,
      runKey: Date.now(),
      startedAt: Date.now(),
    })
  }, [draft])

  useEffect(() => {
    if (!session || phase !== 'loading') return

    if (connection === 'error') {
      setPhase('error')
      return
    }

    const hasData =
      candles.length >= MIN_BARS &&
      candleOpenTime != null &&
      connection === 'live'

    if (!hasData) return

    const elapsed = Date.now() - session.startedAt
    const minUiMs = 750
    const wait = Math.max(0, minUiMs - elapsed)
    const t = window.setTimeout(() => setPhase('ready'), wait)
    return () => clearTimeout(t)
  }, [session, phase, candles.length, candleOpenTime, connection])

  const live = connection === 'live'
  const pending = connection === 'connecting' || connection === 'reconnecting'
  const showResults = session != null && phase === 'ready'
  const showLoadingBlock = session != null && phase === 'loading'
  const showError = phase === 'error' && session != null

  const retry = () => {
    setPhase('loading')
    setSession((s) =>
      s
        ? { ...s, runKey: Date.now(), startedAt: Date.now() }
        : { asset: draft, runKey: Date.now(), startedAt: Date.now() },
    )
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-5 px-4 pb-12 pt-8 sm:gap-6 sm:px-6 sm:pt-10">
      <header className="flex flex-col gap-4 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-slate-500">
            <LineChart className="size-3.5 text-cyan-400/80" aria-hidden />
            Signal Desk
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Binary <span className="text-cyan-300">Analyzer</span>
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-slate-400">
            Search for a pair, tap <strong className="text-slate-300">Analyze</strong>, then review the
            candle countdown and the next 1-minute bias (CALL / PUT) with full confluence context.
          </p>
        </div>

        {session && (
          <div
            className={[
              'inline-flex shrink-0 items-center gap-2 self-start rounded-full border px-3 py-1.5 text-xs font-medium',
              live && 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200',
              pending && 'border-amber-500/25 bg-amber-500/10 text-amber-100',
              connection === 'error' && 'border-rose-500/30 bg-rose-500/10 text-rose-100',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {live ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
            {connection === 'live' && 'Live'}
            {connection === 'connecting' && 'Connecting'}
            {connection === 'reconnecting' && 'Reconnecting'}
            {connection === 'error' && 'Feed error'}
          </div>
        )}
      </header>

      <motion.section
        layout
        className="rounded-[1.35rem] border border-white/[0.09] bg-gradient-to-b from-white/[0.07] to-white/[0.02] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl sm:p-6"
      >
        <SearchablePairSelect
          draft={draft}
          onDraftChange={setDraft}
          onAnalyze={analyze}
          analyzing={phase === 'loading'}
        />
      </motion.section>

      {lastError && session && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-rose-500/25 bg-rose-950/40 px-4 py-3 text-sm text-rose-100">
          <span className="flex-1">{lastError}</span>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-50 hover:bg-rose-500/25"
          >
            <RefreshCw className="size-3.5" />
            Retry
          </button>
        </div>
      )}

      {showError && !lastError && (
        <div className="rounded-2xl border border-amber-500/25 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">
          The feed is taking longer than expected.{' '}
          <button type="button" onClick={retry} className="font-semibold underline">
            Try again
          </button>
        </div>
      )}

      {showLoadingBlock && (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center gap-4 rounded-[1.35rem] border border-white/[0.08] bg-[#070b14]/90 py-16 backdrop-blur-xl"
        >
          <Loader2 className="size-12 animate-spin text-cyan-400" aria-hidden />
          <div className="text-center">
            <p className="text-base font-semibold text-white">Loading market data…</p>
            <p className="mt-1 text-sm text-slate-500">
              {session?.asset.label} — syncing candles and indicators
            </p>
          </div>
        </motion.section>
      )}

      {showResults && session && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex flex-col gap-5"
        >
          <PredictionPanel signal={signal} livePrice={livePrice} holdActive={holdActive} />

          <CandleCountdown candleOpenTime={candleOpenTime} granularitySec={granularitySec} />

          <MetricsStrip signal={signal} />
          <ConfluenceCard signal={signal} />

          <section className="flex min-h-[340px] flex-col overflow-hidden rounded-[1.35rem] border border-white/[0.09] bg-[#060a12]/90 p-1 shadow-inner backdrop-blur-xl sm:min-h-[420px]">
            <div className="flex items-center justify-between px-4 py-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                Chart
              </h2>
              <span className="font-mono text-[11px] text-slate-500">
                1m · {session.asset.label}
              </span>
            </div>
            <div className="flex min-h-0 flex-1 px-2 pb-3">
              <PriceChart
                key={`${session.asset.symbol}-${session.runKey}`}
                candles={candles}
                symbol={session.asset.symbol}
              />
            </div>
          </section>
        </motion.div>
      )}

      {!session && (
        <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center text-sm text-slate-500">
          Select a pair above, then tap <span className="text-slate-300">Analyze</span> to load the
          signal, candle timer, and chart.
        </p>
      )}

      <RiskDisclaimer />
    </div>
  )
}
