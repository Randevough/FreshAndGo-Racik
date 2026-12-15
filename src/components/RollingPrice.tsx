import { AnimatePresence, m, useReducedMotion } from 'framer-motion'
import { SILK_EASE } from '../lib/motion'
import { formatRupiah } from '../lib/scentPricing'

interface RollingPriceProps {
  amount: number
  className?: string
}

export default function RollingPrice({ amount, className = '' }: RollingPriceProps) {
  const prefersReduced = useReducedMotion()

  if (prefersReduced) {
    return (
      <span className={`tabular-nums ${className}`.trim()} aria-live="polite">
        {formatRupiah(amount)}
      </span>
    )
  }

  return (
    <span
      className={`inline-flex overflow-hidden align-baseline tabular-nums ${className}`.trim()}
      aria-live="polite"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={amount}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: SILK_EASE }}
          className="inline-block tabular-nums"
        >
          {formatRupiah(amount)}
        </m.span>
      </AnimatePresence>
    </span>
  )
}
