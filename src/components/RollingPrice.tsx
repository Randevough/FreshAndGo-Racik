import { useEffect } from 'react'
import { m, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { formatRupiah } from '../lib/scentPricing'

interface RollingPriceProps {
  amount: number
  className?: string
}

export default function RollingPrice({ amount, className = '' }: RollingPriceProps) {
  const prefersReduced = useReducedMotion()
  const spring = useSpring(amount, { stiffness: 180, damping: 26 })
  const display = useTransform(spring, (latest) => formatRupiah(Math.round(latest)))

  useEffect(() => {
    if (prefersReduced) {
      spring.jump(amount)
      return
    }
    spring.set(amount)
  }, [amount, prefersReduced, spring])

  if (prefersReduced) {
    return (
      <span className={`tabular-nums ${className}`.trim()} aria-live="polite">
        {formatRupiah(amount)}
      </span>
    )
  }

  return (
    <m.span
      className={`rolling-price inline-block tabular-nums ${className}`.trim()}
      aria-live="polite"
    >
      {display}
    </m.span>
  )
}
