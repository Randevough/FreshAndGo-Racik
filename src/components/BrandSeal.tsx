import { useId } from 'react'

interface BrandSealProps {
  size?: number
  showLockup?: boolean
}

export default function BrandSeal({ size = 40, showLockup = true }: BrandSealProps) {
  const uid = useId().replace(/:/g, '')
  const ringClipId = `fng-seal-ring-${uid}`
  const sheenGradId = `fng-seal-sheen-${uid}`

  return (
    <span className="brand-lockup">
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
        className="brand-seal-svg shrink-0"
      >
        <defs>
          <clipPath id={ringClipId}>
            <circle cx="22" cy="22" r="21" />
          </clipPath>
          <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="46%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="54%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Carbon black seal + Citrus Gold outer ring (locked inner geometry) */}
        <circle cx="22" cy="22" r="19.5" fill="#111210" stroke="#F2CB16" strokeWidth="3" />

        {/* Fresh Aqua "F" geometric bar */}
        <path
          d="M12.5 14.5H20.5M12.5 14.5V23.5M12.5 18.8H18.5"
          stroke="#67CFF6"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Citrus Gold ampersand/divider dot */}
        <rect x="20" y="20.8" width="4" height="2.4" rx="1.2" fill="#F2CB16" />

        {/* Peony Pink signature 45-deg wedge "o" motif (solid/locked) */}
        <g>
          <path d="M32.4 20.6A5.6 5.6 0 1 0 33.4 25.4L28 24Z" fill="#E691B6" />
          <circle cx="28" cy="24" r="1.9" fill="#111210" />
        </g>

        {/* Bottom gold perfume bar */}
        <rect x="14" y="31.5" width="16" height="2" rx="1" fill="#F2CB16" />

        {/* Subtle metallic sheen sweep across the gold seal on hover */}
        <g clipPath={`url(#${ringClipId})`} style={{ pointerEvents: 'none' }}>
          <rect
            className="brand-seal-sheen"
            x="-24"
            y="-4"
            width="16"
            height="52"
            fill={`url(#${sheenGradId})`}
          />
        </g>
      </svg>

      {showLockup && (
        <span className="brand-lockup-text">
          <span className="brand-lockup-name">Fresh &amp; Go</span>
          <span className="brand-lockup-sub">Perfume Atelier</span>
        </span>
      )}
    </span>
  )
}
