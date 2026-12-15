import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { formatRupiah } from '../lib/scentPricing'

interface RollingPriceProps {
  amount: number
  className?: string
}

export default function RollingPrice({ amount, className = '' }: RollingPriceProps) {
  const prefersReduced = useReducedMotion()
  const [display, setDisplay] = useState(amount)
  const prevRef = useRef(amount)

  useEffect(() => {
    if (prefersReduced || prevRef.current === amount) {
      prevRef.current = amount
      setDisplay(amount)
      return
    }

    const startVal = prevRef.current
    const diff = amount - startVal
    const duration = 200
    const startTime = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / duration)
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = Math.round((startVal + diff * eased) / 500) * 500
      setDisplay(progress >= 1 ? amount : current)
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        prevRef.current = amount
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafId)
      prevRef.current = amount
    }
  }, [amount, prefersReduced])

  return (
    <span className={`tabular-nums ${className}`.trim()} aria-live="polite">
      {formatRupiah(display)}
    </span>
  )
}