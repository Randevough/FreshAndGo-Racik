import { useEffect, useState, type CSSProperties } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { MICRO_EASE, SPRING_MORPH } from '../../lib/motion'
import type { BottleSizeMl, ConcentrationCode } from '../../types'

interface BottlePreviewProps {
  labelName: string
  labelSubtitle: string
  sizeMl: BottleSizeMl
  concentration: ConcentrationCode
  topColor: string
  middleColor: string
  baseColor: string
  dominantColor?: string
  sprayKey?: number
}

const CONC_LABEL: Record<ConcentrationCode, string> = {
  EDT: 'EAU DE TOILETTE',
  EDP: 'EAU DE PARFUM',
  Extrait: 'EXTRAIT DE PARFUM',
}

const FILL_SCALE_BY_SIZE: Record<BottleSizeMl, number> = {
  30: 0.72,
  50: 0.86,
  100: 1,
}

export default function BottlePreview({
  labelName,
  labelSubtitle,
  sizeMl,
  concentration,
  topColor,
  middleColor,
  baseColor,
  dominantColor,
  sprayKey = 0,
}: BottlePreviewProps) {
  const displayName = (labelName.trim() || 'Racikan Kustom').slice(0, 24)
  const displaySub = (labelSubtitle.trim() || 'Fresh & Go Atelier').slice(0, 36)
  const [showPuff, setShowPuff] = useState(false)

  useEffect(() => {
    if (!sprayKey) return
    setShowPuff(true)
    const timer = window.setTimeout(() => setShowPuff(false), 360)
    return () => window.clearTimeout(timer)
  }, [sprayKey])

  const style = {
    '--liquid-top': topColor,
    '--liquid-mid': middleColor,
    '--liquid-base': baseColor,
    '--aura-color': dominantColor ?? middleColor,
  } as CSSProperties

  const fillScale = FILL_SCALE_BY_SIZE[sizeMl]

  return (
    <div className="svg-stage bottle-stage" style={style}>
      <span className="svg-stage-title">Live Bottle Preview</span>
      <div className="bottle-canvas">
        <div className="bottle-aura" aria-hidden="true" />
        <svg
          className="bottle-svg"
          viewBox="0 0 220 272"
          role="img"
          aria-label={`Preview botol ${displayName}, ${sizeMl} ml ${CONC_LABEL[concentration]}`}
        >
          <defs>
            <linearGradient id="fng-liquid-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" style={{ stopColor: 'var(--liquid-top)', stopOpacity: 0.48 }} />
              <stop offset="50%" style={{ stopColor: 'var(--liquid-mid)', stopOpacity: 0.62 }} />
              <stop offset="100%" style={{ stopColor: 'var(--liquid-base)', stopOpacity: 0.78 }} />
            </linearGradient>
            <linearGradient id="fng-glass-shine" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
              <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.08" />
              <stop offset="85%" stopColor="#FFFFFF" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.34" />
            </linearGradient>
          </defs>

          {/* 350ms Nozzle Spray Micro-Puff */}
          <AnimatePresence>
            {showPuff && (
              <m.g
                key={sprayKey}
                initial={{ opacity: 0.75, scale: 0.6, y: 6 }}
                animate={{ opacity: 0, scale: 1.35, y: -12 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: MICRO_EASE }}
                style={{ transformOrigin: '110px 20px' }}
              >
                <circle cx="94" cy="14" r="6" fill="var(--liquid-top)" fillOpacity="0.45" />
                <circle cx="110" cy="8" r="8" fill="var(--liquid-mid)" fillOpacity="0.4" />
                <circle cx="126" cy="14" r="6" fill="var(--liquid-base)" fillOpacity="0.4" />
                <circle cx="82" cy="18" r="3" fill="var(--color-fresh)" fillOpacity="0.5" />
                <circle cx="138" cy="18" r="3" fill="var(--color-peony)" fillOpacity="0.5" />
              </m.g>
            )}
          </AnimatePresence>

          {/* Soft base shadow */}
          <ellipse cx="110" cy="258" rx="64" ry="7" fill="var(--color-ink)" fillOpacity="0.09" />

          {/* Matte Carbon atomizer cap */}
          <rect x="82" y="28" width="56" height="36" rx="7" fill="var(--color-ink)" />
          <rect x="88" y="32" width="8" height="28" rx="3" fill="#FFFFFF" fillOpacity="0.14" />

          {/* Thin Citrus Gold collar ring */}
          <rect x="90" y="64" width="40" height="5" rx="2" fill="var(--color-gold)" />
          <rect
            x="92"
            y="69"
            width="36"
            height="9"
            rx="2"
            fill="var(--color-line)"
            stroke="var(--color-ink)"
            strokeOpacity="0.18"
          />

          {/* Apothecary glass body */}
          <rect
            x="44"
            y="78"
            width="132"
            height="174"
            rx="18"
            fill="var(--color-surface)"
            stroke="var(--color-ink)"
            strokeOpacity="0.24"
            strokeWidth="1.5"
          />

          {/* Morphing 3-layer perfume liquid (GPU scaleY) */}
          <m.g
            animate={{ scaleY: fillScale }}
            transition={SPRING_MORPH}
            style={{ transformOrigin: '110px 244px' }}
          >
            <rect x="50" y="96" width="120" height="148" rx="12" fill="url(#fng-liquid-grad)" />
            <path
              d="M52 104 Q82 98 110 104 T168 104"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.55"
              strokeWidth="2"
            />
          </m.g>

          {/* Glass reflection overlay */}
          <rect x="48" y="82" width="124" height="166" rx="14" fill="url(#fng-glass-shine)" />

          {/* Thick glass base */}
          <rect x="50" y="232" width="120" height="14" rx="6" fill="var(--color-paper)" fillOpacity="0.68" />

          {/* Minimalist engraved paper label */}
          <rect
            x="58"
            y="114"
            width="104"
            height="104"
            rx="6"
            fill="var(--color-paper)"
            stroke="var(--color-line)"
            strokeWidth="1"
          />

          {/* Citrus Gold editorial rule */}
          <rect x="94" y="124" width="32" height="2.5" rx="1.25" fill="var(--color-gold)" />

          <text
            x="110"
            y="138"
            textAnchor="middle"
            fontSize="7"
            fontWeight="700"
            letterSpacing="1.4"
            fill="var(--color-muted)"
          >
            FRESH &amp; GO
          </text>

          <text
            x="110"
            y="160"
            textAnchor="middle"
            fontSize={displayName.length > 16 ? '9.8' : '11.5'}
            fontWeight="700"
            fill="var(--color-ink)"
          >
            {displayName}
          </text>

          <text x="110" y="176" textAnchor="middle" fontSize="7.5" fill="var(--color-muted)">
            {displaySub.length > 26 ? `${displaySub.slice(0, 25)}...` : displaySub}
          </text>

          <line x1="74" y1="188" x2="146" y2="188" stroke="var(--color-line)" strokeWidth="1" />

          <text
            x="110"
            y="202"
            textAnchor="middle"
            fontSize="6.5"
            fontWeight="700"
            letterSpacing="0.8"
            fill="var(--color-ink)"
          >
            {CONC_LABEL[concentration]}
          </text>

          <text x="110" y="212" textAnchor="middle" fontSize="7" fill="var(--color-muted)">
            {sizeMl} ML · BESPOKE LAB
          </text>
        </svg>
      </div>
    </div>
  )
}