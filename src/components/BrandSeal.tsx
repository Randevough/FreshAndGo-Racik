import { m } from 'framer-motion'
import { SPRING_POP } from '../lib/motion'

interface BrandSealProps {
  size?: number
  showLockup?: boolean
}

export default function BrandSeal({ size = 40, showLockup = true }: BrandSealProps) {
  return (
    <span className="brand-lockup">
      <m.svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
        initial="rest"
        whileHover="hover"
      >
        {/* Carbon black seal + Citrus Gold outer ring */}
        <circle cx="22" cy="22" r="19.5" fill="var(--color-ink)" stroke="var(--color-gold)" strokeWidth="3" />

        {/* Fresh Aqua "F" geometric bar */}
        <path
          d="M12.5 14.5H20.5M12.5 14.5V23.5M12.5 18.8H18.5"
          stroke="var(--color-fresh)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Citrus Gold ampersand/divider dot */}
        <rect x="20" y="20.8" width="4" height="2.4" rx="1.2" fill="var(--color-gold)" />

        {/* Peony Pink signature 45-deg wedge "o" motif */}
        <m.g
          style={{ transformOrigin: '28px 24px' }}
          variants={{
            rest: { rotate: 0 },
            hover: { rotate: 12, transition: SPRING_POP },
          }}
        >
          <path
            d="M32.4 20.6A5.6 5.6 0 1 0 33.4 25.4L28 24Z"
            fill="var(--color-peony)"
          />
          <circle cx="28" cy="24" r="1.9" fill="var(--color-ink)" />
        </m.g>

        {/* Bottom gold perfume bar */}
        <rect x="14" y="31.5" width="16" height="2" rx="1" fill="var(--color-gold)" />
      </m.svg>

      {showLockup && (
        <span className="brand-lockup-text">
          <span className="brand-lockup-name">Fresh &amp; Go</span>
          <span className="brand-lockup-sub">Perfume Atelier</span>
        </span>
      )}
    </span>
  )
}