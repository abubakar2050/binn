import { motion } from 'framer-motion'
import type { SignalResult } from '../lib/signalEngine'

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-2">
      <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">{label}</div>
      <div className="font-mono text-sm font-semibold text-slate-100">{value}</div>
    </div>
  )
}

export function MetricsStrip({ signal }: { signal: SignalResult | null }) {
  const m = signal?.metrics
  const fmt = (n: number | null, d = 2) => (n == null ? '—' : n.toFixed(d))

  return (
    <motion.div
      layout
      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
    >
      <Cell label="RSI(14)" value={fmt(m?.rsi ?? null, 1)} />
      <Cell label="Stoch %K / %D" value={`${fmt(m?.stochK ?? null, 0)} / ${fmt(m?.stochD ?? null, 0)}`} />
      <Cell label="EMA 9 / 21" value={`${fmt(m?.ema9 ?? null, 5)} / ${fmt(m?.ema21 ?? null, 5)}`} />
      <Cell label="BB upper / lower" value={`${fmt(m?.bbUpper ?? null, 5)} / ${fmt(m?.bbLower ?? null, 5)}`} />
    </motion.div>
  )
}
