import { AnimatePresence, motion } from 'framer-motion'
import { Activity, Lock, TrendingDown, TrendingUp } from 'lucide-react'
import type { SignalResult } from '../lib/signalEngine'

type Props = {
  signal: SignalResult | null
  livePrice: number | null
  /** Live engine says neutral / opposite, but UI is holding the last CALL/PUT. */
  holdActive?: boolean
}

export function PredictionPanel({ signal, livePrice, holdActive }: Props) {
  const s = signal?.signal ?? 'NEUTRAL'

  const glow =
    s === 'BUY'
      ? 'shadow-[0_0_60px_rgba(34,211,238,0.45)]'
      : s === 'SELL'
        ? 'shadow-[0_0_60px_rgba(251,113,133,0.45)]'
        : 'shadow-[0_0_40px_rgba(148,163,184,0.2)]'

  const border =
    s === 'BUY'
      ? 'border-cyan-400/40'
      : s === 'SELL'
        ? 'border-rose-400/40'
        : 'border-white/10'

  const label =
    s === 'BUY' ? 'BUY (CALL)' : s === 'SELL' ? 'SELL (PUT)' : 'NEUTRAL'

  return (
    <motion.div
      layout
      className={[
        'relative overflow-hidden rounded-3xl border bg-white/5 p-6 backdrop-blur-2xl',
        border,
        glow,
      ].join(' ')}
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-transparent opacity-40" />

      <div className="relative flex flex-col items-center gap-2 text-center">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-slate-400">
          <Activity className="size-3.5" />
          Next 1-minute candle
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={label + (signal?.strength ?? '')}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col items-center gap-3"
          >
            <div
              className={[
                'flex items-center gap-3 text-4xl font-bold tracking-tight sm:text-5xl',
                s === 'BUY' && 'text-cyan-200',
                s === 'SELL' && 'text-rose-200',
                s === 'NEUTRAL' && 'text-slate-200',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {s === 'BUY' && <TrendingUp className="size-10 sm:size-12" aria-hidden />}
              {s === 'SELL' && <TrendingDown className="size-10 sm:size-12" aria-hidden />}
              <span>{label}</span>
            </div>

            {signal && (
              <>
                <p className="text-xs font-medium text-slate-400">{signal.headline}</p>
                <p className="max-w-md text-sm leading-relaxed text-slate-300">{signal.detail}</p>
              </>
            )}

            {!signal && livePrice != null && (
              <p className="text-sm text-slate-400">Finalizing indicators…</p>
            )}

            {!signal && livePrice == null && (
              <p className="text-sm text-slate-400">Waiting for enough candles to score the setup.</p>
            )}

            {livePrice != null && (
              <p className="font-mono text-sm text-slate-400">
                Live: <span className="text-slate-100">{livePrice.toFixed(5)}</span>
              </p>
            )}

            {holdActive && s !== 'NEUTRAL' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-500/40 bg-slate-900/60 px-3 py-1 text-[11px] font-medium text-slate-300">
                <Lock className="size-3" aria-hidden />
                Held at least 1m + through candle close — no neutral flicker
              </span>
            )}

            {signal && signal.strength === 'strong' && (
              <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-100">
                Strong confluence
              </span>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
