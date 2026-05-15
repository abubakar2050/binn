import { motion } from 'framer-motion'
import type { SignalResult } from '../lib/signalEngine'

export function ConfluenceCard({ signal }: { signal: SignalResult | null }) {
  if (!signal) return null
  const { buy, sell, buyReasons, sellReasons } = signal.confluence

  return (
    <motion.div
      layout
      className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Confluence
        </h3>
        <div className="flex gap-3 font-mono text-xs">
          <span className="text-cyan-200">CALL votes: {buy}</span>
          <span className="text-rose-200">PUT votes: {sell}</span>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-[11px] font-medium uppercase text-cyan-300/80">Bullish / CALL</p>
          <ul className="space-y-1 text-xs text-slate-300">
            {buyReasons.length ? buyReasons.map((t) => <li key={t}>• {t}</li>) : <li>• —</li>}
          </ul>
        </div>
        <div>
          <p className="mb-1 text-[11px] font-medium uppercase text-rose-300/80">Bearish / PUT</p>
          <ul className="space-y-1 text-xs text-slate-300">
            {sellReasons.length ? sellReasons.map((t) => <li key={t}>• {t}</li>) : <li>• —</li>}
          </ul>
        </div>
      </div>
    </motion.div>
  )
}
