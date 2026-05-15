import { motion } from 'framer-motion'
import { Timer } from 'lucide-react'
import { useEffect, useState } from 'react'

type Props = {
  candleOpenTime: number | null
  granularitySec: number
}

function formatRemain(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

export function CandleCountdown({ candleOpenTime, granularitySec }: Props) {
  const [remain, setRemain] = useState(0)

  useEffect(() => {
    const tick = () => {
      if (!candleOpenTime) {
        setRemain(0)
        return
      }
      const now = Date.now() / 1000
      const end = candleOpenTime + granularitySec
      setRemain(end - now)
    }
    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [candleOpenTime, granularitySec])

  return (
    <motion.div
      layout
      className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-xl"
    >
      <div className="flex items-center gap-2 text-slate-300">
        <Timer className="size-4 text-cyan-300" aria-hidden />
        <span className="text-xs font-medium uppercase tracking-wider">Candle closes in</span>
      </div>
      <span className="font-mono text-lg font-semibold tabular-nums text-white">
        {candleOpenTime ? formatRemain(remain) : '—:—'}
      </span>
    </motion.div>
  )
}
