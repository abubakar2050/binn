import { motion } from 'framer-motion'
import { AlertTriangle } from 'lucide-react'

export function RiskDisclaimer() {
  return (
    <motion.footer
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 text-left backdrop-blur-xl"
    >
      <div className="flex gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-300" aria-hidden />
        <div className="space-y-2 text-xs leading-relaxed text-amber-100/90">
          <p className="font-semibold text-amber-200">Risk warning</p>
          <p>
            Binary options are extremely risky and can result in the full loss of your stake. This
            application is an educational technical-analysis dashboard — not financial advice, not a
            guaranteed system, and not affiliated with any broker.
          </p>
          <p>
            Test on a <strong>demo account</strong> only, expect indicator lag and repainting on the
            forming candle, and tune parameters before any real capital is considered.
          </p>
        </div>
      </div>
    </motion.footer>
  )
}
