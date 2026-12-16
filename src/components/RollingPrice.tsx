import { useEffect, useRef, useState } from 'react'
import { m, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { formatRupiah } from '../lib/scentPricing'

interface RollingPriceProps {
  amount: number
  className?: string
}

export default function RollingPrice({ amount, className = '' }: RollingPriceProps) {
  const prefersReduced = useReducedMotion()
  const spring = useSpring(amount, { stiffness: 260, damping: 30, mass: 0.8 })
  const display = useTransform(spring, (latest) => formatRupiah(Math.round(latest)))
  const [pulsing, setPulsing] = useState(false)
  const mountedRef = useRef(false)

  useEffect(() => {
    if (prefersReduced) {
      spring.jump(amount)
      return
    }
    spring.set(amount)
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    setPulsing(true)
    const timer = window.setTimeout(() => setPulsing(false), 200)
    return () => window.clearTimeout(timer)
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
      className={`rolling-price inline-block tabular-nums ${pulsing ? 'is-pulsing' : ''} ${className}`.trim()}
      aria-live="polite"
    >
      {display}
    </m.span>
  )
}
