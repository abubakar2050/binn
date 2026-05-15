import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ASSETS, type MarketAsset } from '../lib/assets'

function matchesQuery(asset: MarketAsset, q: string): boolean {
  if (!q.trim()) return true
  const s = q.trim().toLowerCase()
  return (
    asset.label.toLowerCase().includes(s) ||
    asset.symbol.toLowerCase().includes(s) ||
    asset.category.toLowerCase().includes(s) ||
    asset.id.toLowerCase().includes(s)
  )
}

type Props = {
  draft: MarketAsset
  onDraftChange: (a: MarketAsset) => void
  onAnalyze: () => void
  analyzing: boolean
  analyzeDisabled?: boolean
}

export function SearchablePairSelect({
  draft,
  onDraftChange,
  onAnalyze,
  analyzing,
  analyzeDisabled,
}: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => ASSETS.filter((a) => matchesQuery(a, query)), [query])

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  const pick = useCallback(
    (a: MarketAsset) => {
      onDraftChange(a)
      setQuery('')
      setOpen(false)
    },
    [onDraftChange],
  )

  return (
    <div ref={rootRef} className="flex flex-col gap-4">
      <div>
        <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
          Pair / instrument
        </label>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/[0.12] bg-black/25 px-4 py-3.5 text-left shadow-inner outline-none ring-cyan-400/0 transition hover:border-white/20 hover:bg-white/[0.06] focus-visible:ring-2"
        >
          <div className="min-w-0 flex-1">
            <div className="truncate text-base font-semibold text-white">{draft.label}</div>
            <div className="truncate font-mono text-xs text-slate-500">{draft.symbol}</div>
          </div>
          <ChevronDown
            className={`size-5 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`}
          />
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="relative z-20 mt-2 overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0a0f1a]/95 shadow-2xl backdrop-blur-2xl"
            >
              <div className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2">
                <Search className="size-4 shrink-0 text-slate-500" aria-hidden />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search e.g. EUR, JPY, Volatility…"
                  className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white outline-none placeholder:text-slate-600"
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white/10 hover:text-white"
                  aria-label="Close"
                >
                  <X className="size-4" />
                </button>
              </div>
              <ul className="max-h-[min(52vh,320px)] overflow-y-auto py-1 [scrollbar-width:thin]">
                {filtered.length === 0 && (
                  <li className="px-4 py-8 text-center text-sm text-slate-500">No matches</li>
                )}
                {filtered.map((a) => {
                  const sel = a.id === draft.id
                  return (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => pick(a)}
                        className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-white/[0.07] ${
                          sel ? 'bg-cyan-500/10' : ''
                        }`}
                      >
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="font-semibold text-slate-100">{a.label}</span>
                          <span className="font-mono text-xs text-slate-500">{a.symbol}</span>
                        </span>
                        <span className="shrink-0 rounded-md border border-white/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-400">
                          {a.category}
                        </span>
                        {sel && <Check className="size-4 shrink-0 text-cyan-400" aria-hidden />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <motion.button
        type="button"
        disabled={analyzing || analyzeDisabled}
        onClick={onAnalyze}
        whileTap={{ scale: analyzing ? 1 : 0.98 }}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-600 px-4 py-4 text-base font-bold text-slate-950 shadow-[0_0_32px_rgba(34,211,238,0.25)] transition enabled:hover:brightness-110 enabled:active:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {analyzing ? (
          <>
            <Loader2 className="size-5 animate-spin" aria-hidden />
            Analyzing…
          </>
        ) : (
          'Analyze'
        )}
      </motion.button>
      <p className="text-center text-xs text-slate-500">
        Choose a pair, tap <span className="text-slate-400">Analyze</span>, then you will see the
        countdown and the CALL / PUT readout.
      </p>
    </div>
  )
}
